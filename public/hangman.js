document.addEventListener("DOMContentLoaded", () => {
  const wordDisplay = document.getElementById("word-display");
  const letterButtons = document.getElementById("letter-buttons");
  const guessesLeft = document.getElementById("guesses-left");
  const gameMessage = document.getElementById("game-message");
  const newGameButton = document.getElementById("new-game");

  //hangman parts
  const hangmanParts = [
    document.querySelector(".head"),
    document.querySelector(".body"),
    document.querySelector(".left-arm"),
    document.querySelector(".right-arm"),
    document.querySelector(".left-leg"),
    document.querySelector(".right-leg"),
  ];

  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  let selectedWord = "";
  let correctLetters = [];
  let wrongLetters = [];
  let remainingGuesses = 6;
  let gameOver = false;

  //get a random word from server from the csv
  async function loadRandomWord() {
    try {
      const response = await fetch("/api/random-hangman");

      if (!response.ok) {
        throw new Error("could not fetch word");
      }

      //store chosen word and convert to upper case for alphabet
      const data = await response.json();
      selectedWord = data.word.toUpperCase();

      console.log("hangman word", selectedWord);

      //start game with new word
      initGame();
    } catch (error) {
      console.error("couldnt load random word:", error);
      gameMessage.textContent = "could not load a word.";
    }
  }

  //reset game
  function initGame() {
    correctLetters = [];
    wrongLetters = [];
    remainingGuesses = 6;
    gameOver = false;

    //display amount of guesses left
    gameMessage.textContent = "";

    guessesLeft.textContent = `Remaining guesses: ${remainingGuesses}`;
    //hide new button game until game finished
    newGameButton.hidden = true;

    //hide hangman body when new game
    hangmanParts.forEach((part) => {
      if (part) part.style.display = "none";
    });

    displayWord();
    createLetterButtons();
  }

  //display the word as blank spaces
  //clear prev word
  function displayWord() {
    wordDisplay.innerHTML = "";

    //split word by letters
    selectedWord.split("").forEach((letter) => {
      const span = document.createElement("span");

      //either display correct letter or incorrect _
      span.textContent = correctLetters.includes(letter) ? letter : "_";

      wordDisplay.appendChild(span);
    });
  }

  //create alphabet buttons
  //clear colours from prev
  function createLetterButtons() {
    letterButtons.innerHTML = "";

    alphabet.forEach((letter) => {
      const button = document.createElement("button");

      button.textContent = letter;
      button.addEventListener("click", () => handleGuess(letter, button));

      letterButtons.appendChild(button);
    });
  }

  //handle players guess
  function handleGuess(letter, button) {
    //check if the game is over or if the letter was already guessed
    //pause if so
    if (
      gameOver ||
      correctLetters.includes(letter) ||
      wrongLetters.includes(letter)
    ) {
      return;
    }
    //check if letter is in word
    if (selectedWord.includes(letter)) {
      //add to correct letters array
      correctLetters.push(letter);
      //change colour
      button.classList.add("correct");
    } else {
      //add to incorrect array
      wrongLetters.push(letter);
      remainingGuesses--;
      button.classList.add("incorrect");

      //reveal hangman drawing
      updateHangman();
    }

    //disable button so letter cannot be pressed
    button.disabled = true;

    displayWord();
    //update guesses
    guessesLeft.textContent = `Remaining guesses: ${remainingGuesses}`;

    checkGameStatus();
  }

  //update hangman drawing
  function updateHangman() {
    //check how many incorrect guesses
    const incorrectGuesses = wrongLetters.length;
    //reveal the drawing by  position of array
    hangmanParts.forEach((part, index) => {
      if (part && index < incorrectGuesses) {
        part.style.display = "block";
      }
    });
  }

  //check whether player has won or lost
  function checkGameStatus() {
    //check letter of selected word against guessed words
    const hasWon = selectedWord
      .split("")
      .every((letter) => correctLetters.includes(letter));

    //display message depending on outcome
    if (hasWon) {
      gameOver = true;
      gameMessage.textContent = "You won! Well done!";
      finishGame();
    } else if (remainingGuesses === 0) {
      gameOver = true;
      gameMessage.textContent = `You lost! The word was ${selectedWord}.`;
      finishGame();
    }
  }

  //finish game by disabling buttons
  function finishGame() {
    letterButtons.querySelectorAll("button").forEach((button) => {
      button.disabled = true;
    });

    newGameButton.hidden = false;
  }

  //new game with new word
  newGameButton.addEventListener("click", loadRandomWord);
  loadRandomWord();
});
