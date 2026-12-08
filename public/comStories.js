const storyWrite = document.getElementById("story-write");
const storyInput = document.getElementById("story-input");

const storyDisplay = document.getElementById("story-display");
const storyCounter = document.getElementById("story-counter");
const previousButton = document.getElementById("previous-story");
const nextButton = document.getElementById("next-story");

const commentsDisplay = document.getElementById("comments-display");
const commentForm = document.getElementById("comment-form");
const commentInput = document.getElementById("comment-input");

let stories = [];
let currentStoryIndex = 0;

document.addEventListener("DOMContentLoaded", async () => {
  await loadStories();
});

//enter program
storyInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    storyWrite.requestSubmit();
  }
});

commentInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    commentForm.requestSubmit();
  }
});

async function loadStories() {
  //ask server for stories
  const response = await fetch("/api/community/stories");
  stories = await response.json();

  //if story exists, display
  if (stories.length > 0) {
    currentStoryIndex = 0;
    displayStory();
  }
}

function displayStory() {
  const story = stories[currentStoryIndex];
  storyDisplay.innerHTML = "";
  const paragraph = document.createElement("p");

  paragraph.textContent = story.text;
  storyDisplay.appendChild(paragraph);

  //story counter 'One of etc.'
  storyCounter.textContent = `Story ${currentStoryIndex + 1} of ${stories.length}`;

  loadComments(story.id);
}

previousButton.addEventListener("click", () => {
  //only change if story exists
  if (stories.length === 0) return;

  //move backward
  currentStoryIndex--;
  //if at end, return to beginning
  if (currentStoryIndex < 0) {
    currentStoryIndex = stories.length - 1;
  }

  displayStory();
});

nextButton.addEventListener("click", () => {
  //only change if stories exist
  if (stories.length === 0) return;

  //move forward
  currentStoryIndex++;

  //if at beginning, return to end
  if (currentStoryIndex >= stories.length) {
    currentStoryIndex = 0;
  }

  displayStory();
});

storyWrite.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = storyInput.value.trim();

  //dont submit empty
  if (text === "") return;

  try {
    //send story to server
    const response = await fetch("/api/community/stories", {
      method: "POST",
      //json config
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: text }),
    });

    //get new story from server
    const newStory = await response.json();
    //newest story displayed first
    stories.unshift(newStory);
    currentStoryIndex = 0;

    displayStory();

    //clear text box
    storyInput.value = "";
  } catch (error) {
    console.error("couldnt submit story", error);
  }
});

async function loadComments(storyId) {
  try {
    //find comments for story
    const response = await fetch(`/api/community/stories/${storyId}/comments`);
    const comments = await response.json();

    //clear comments when scrolling
    commentsDisplay.innerHTML = "";

    //if no comments -d isplay message
    if (comments.length === 0) {
      commentsDisplay.textContent = "No Comments :(";
      return;
    }

    comments.forEach((comment) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = comment.text;
      commentsDisplay.appendChild(paragraph);
    });
  } catch (error) {
    console.error("couldnt load comments", error);
  }
}

commentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = commentInput.value.trim();

  //dont submit empty
  if (text === "") return;

  //check if there is story
  if (stories.length === 0) return;

  //get ID of displayed story
  const storyId = stories[currentStoryIndex].id;

  try {
    //send to server with correct story
    const response = await fetch(`/api/community/stories/${storyId}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({ text: text }),
    });

    if (!response.ok) {
      throw new Error("Could not submit comment");
    }

    commentInput.value = "";

    //reload comment to show
    await loadComments(storyId);
  } catch (error) {
    console.error("couldnt submit comment", error);
  }
});
