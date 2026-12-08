import express from "express";
import { readFile } from "fs/promises";
import sqlite3 from "sqlite3";

const app = express();
const port = process.env.PORT || 3000;

//sqlite database for storing stories and words
const db = new sqlite3.Database("./stories.db");

//params are values that will be inserted into sqlite
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    //recieve sql command
    db.run(sql, params, function (error) {
      if (error) {
        reject(error);
      } else {
        resolve(this);
      }
    });
  });
}

//retrieves one row from database
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    //matching retraction
    db.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
      } else {
        resolve(row);
      }
    });
  });
}

//new
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
      } else {
        resolve(rows);
      }
    });
  });
}

let words = [];
let dailyWords = [];

function getToday() {
  return new Date().toDateString();
}

function chooseDailyWords() {
  const shuffledWords = [...words].sort(() => Math.random() - 0.5);
  dailyWords = shuffledWords.slice(0, 3);
}

async function saveDailyWords() {
  //insert - create new row if doesnt exist
  //replace - if has the same id, change row 1
  await run(
    `INSERT OR REPLACE INTO daily_words (id, date, words)
     VALUES (1, ?, ?)`,
    //? are placeholders
    [getToday(), JSON.stringify(dailyWords)],
  );
}

//check if daily words are chosen
async function loadDailyWords() {
  //look for date and words
  const saved = await get("SELECT date, words FROM daily_words WHERE id = 1");
  //does row exist and does it match todays date?
  if (saved && saved.date === getToday()) {
    //load existing words for todays date
    //so words are same even on refresh
    dailyWords = JSON.parse(saved.words);
  } else {
    //if no words are saved, chose new daily words
    chooseDailyWords();
    //save words in db
    await saveDailyWords();
  }
}

//create db tables
async function createTables() {
  //create table 'progress' - stories
  //store stories from website and which column to go into
  await run(`
    CREATE TABLE IF NOT EXISTS progress (
      id INTEGER PRIMARY KEY,
      display_one TEXT,
      display_two TEXT,
      next_display INTEGER
    )
  `);

  //create first 'progress' row
  //create row if doesnt exist
  // display_one and display_two start as empty strings.
  // next_display starts at 1 so first story goes there
  await run(`
    INSERT OR IGNORE INTO progress
    (id, display_one, display_two, next_display)
    VALUES (1, '', '', 1)
  `);

  //daily words table
  //storing daily words and date
  await run(`
    CREATE TABLE IF NOT EXISTS daily_words (
      id INTEGER PRIMARY KEY,
      date TEXT,
      words TEXT
    )
  `);

  //community words table and comments
  //id
  await run(`
    CREATE TABLE IF NOT EXISTS community_stories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL
    )
`);

  await run(`
    CREATE TABLE IF NOT EXISTS story_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      story_id INTEGER NOT NULL,
      text TEXT NOT NULL,
      FOREIGN KEY (story_id) REFERENCES community_stories(id)
    )
  `);
}

async function getRandomHangmanWord() {
  //read words from csv file
  const csv = await readFile("./public/data/csvWords.csv", "utf8");

  //split into separate words and remove empty lines
  //only use words 5 or more letters longer
  const words = csv
    .split(/\r?\n/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 5);

  //choose a random word
  const randomIndex = Math.floor(Math.random() * words.length);
  const randomWord = words[randomIndex];

  return randomWord;
}

async function startServer() {
  try {
    //utf8 for nodejs to read
    const csvText = await readFile("public/data/csvWords.csv", "utf8");
    words = csvText.trim().split(/\r?\n/);

    await createTables();
    //load words if available
    await loadDailyWords();
    let currentDate = getToday();

    //check every minute for date
    setInterval(async () => {
      const today = getToday();
      //if date is different, new date
      //chose new random words and upload
      if (today !== currentDate) {
        console.log("new day");
        chooseDailyWords();
        await saveDailyWords();
        currentDate = today;
      }
    }, 60 * 1000);

    //pragma keys used to link stories and comments
    app.use(express.json());
    await run("PRAGMA foreign_keys = ON");
    app.use(express.static("public"));

    app.get("/", (req, res) => {
      res.sendFile("index.html", {
        root: "public",
      });
    });

    //browser requesting stories
    app.get("/api/community/stories", async (req, res) => {
      try {
        //get story by newest first
        const stories = await all(
          "SELECT * FROM community_stories ORDER BY id DESC",
        );

        //send story to browser
        res.json(stories);
      } catch (error) {
        console.error(error);
        res.status(500).json({
          error: "Could not load stories",
        });
      }
    });

    app.get("/api/random-hangman", async (req, res) => {
      try {
        const word = await getRandomHangmanWord();

        res.json({ word: word });
      } catch (error) {
        console.error("couldnt get random hangman word", error);
        res.status(500).json({ error: "couldnt get random word" });
      }
    });

    //new story uploaded
    app.post("/api/community/stories", async (req, res) => {
      try {
        //recieve from browser and trim
        const text = req.body.text?.trim();

        //check if empty
        if (!text) {
          return res.status(400).json({
            error: "no story",
          });
        }

        //save story as new database row
        const result = await run(
          "INSERT INTO community_stories (text) VALUES (?)",
          [text],
        );

        //retrieve new saved story
        const story = await get(
          "SELECT * FROM community_stories WHERE id = ?",
          [result.lastID],
        );

        //send back to browser
        res.json(story);
      } catch (error) {
        console.error(error);
        res.status(500).json({
          error: "couldnt save story",
        });
      }
    });

    //browser requesting comments
    app.get("/api/community/stories/:storyId/comments", async (req, res) => {
      try {
        //get story ID from URL
        const storyId = Number(req.params.storyId);

        //find comments linked to THIS story
        const comments = await all(
          `SELECT * FROM story_comments
       WHERE story_id = ?
       ORDER BY id ASC`,
          [storyId],
        );

        //send to browser
        res.json(comments);
      } catch (error) {
        console.error(error);
        res.status(500).json({
          error: "couldnt load comments",
        });
      }
    });

    //save comment from browser
    app.post("/api/community/stories/:storyId/comments", async (req, res) => {
      try {
        //get story ID and comment text
        const storyId = Number(req.params.storyId);
        const text = req.body.text?.trim();

        //save comment and link it to THE story
        const result = await run(
          `INSERT INTO story_comments (story_id, text)
       VALUES (?, ?)`,
          [storyId, text],
        );

        //retrieve new comment
        const comment = await get("SELECT * FROM story_comments WHERE id = ?", [
          result.lastID,
        ]);

        //send back to browser
        res.json(comment);
      } catch (error) {
        console.error(error);
        res.status(500).json({
          error: "Could not save comment",
        });
      }
    });

    //browser requesting daily words
    app.get("/api/daily-words", (req, res) => {
      res.json({ words: dailyWords });
    });

    //browser and saved stories - req and send
    app.get("/api/progress", async (req, res) => {
      try {
        //retrieve 'progress' (stories) from db
        const progress = await get("SELECT * FROM progress WHERE id = 1");
        res.json(progress);
      } catch (error) {
        res.status(500).json({
          error: "Could not load progress",
        });
      }
    });

    //new story to replace
    app.post("/api/stories", async (req, res) => {
      try {
        //recieve story from browser and trim to fit
        const text = req.body.text?.trim();
        //check if empty
        if (!text) {
          return res.status(400).json({
            error: "no story",
          });
        }

        //find current progress from db
        //* = all

        const current = await get("SELECT * FROM progress WHERE id = 1");

        //check which one is next_display,
        //if box 1, save in box 1
        if (current.next_display === 1) {
          await run(
            `UPDATE progress
             SET display_one = ?,
                 next_display = 2
             WHERE id = 1`,
            [text],
          );
        } else {
          // if not, save to box 2
          await run(
            `UPDATE progress
             SET display_two = ?,
                 next_display = 1
             WHERE id = 1`,
            [text],
          );
        }

        //get updated progress
        const progress = await get("SELECT * FROM progress WHERE id = 1");

        //send updated progress row to browser to update
        res.json(progress);
      } catch (error) {
        res.status(500).json({
          error: "Could not save story",
        });
      }
    });

    app.listen(port, () => {
      console.log(`Example app listening on port ${port}`);
    });
  } catch (error) {
    console.error("Could not start server:", error);
  }
}

startServer();
