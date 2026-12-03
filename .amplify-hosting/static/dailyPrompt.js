const storyInput = document.getElementById("story-input");
const submitButton = document.getElementById("submit-story");
const displayOne = document.getElementById("display-one");
const displayTwo = document.getElementById("display-two");

document.addEventListener("DOMContentLoaded", async () => {
  await showWords();
  await loadStories();
});

async function showWords() {
  //ask server for daily words

  const response = await fetch("/api/daily-words");
  const data = await response.json();
  //find html container
  const container = document.getElementById("random-words");
  //clear container
  container.innerHTML = "";
  data.words.forEach((word) => {
    //new p element for each word
    const p = document.createElement("p");
    p.textContent = word;
    container.appendChild(p);
  });
}

function displayStories(progress) {
  //clear box before adding new stories
  displayOne.innerHTML = "";
  displayTwo.innerHTML = "";
  //create p element for story
  if (progress.display_one) {
    const storyOne = document.createElement("p");
    //add story from progress in db
    storyOne.textContent = progress.display_one;
    //to box 1
    displayOne.appendChild(storyOne);
  }
  //box 2
  if (progress.display_two) {
    const storyTwo = document.createElement("p");
    storyTwo.textContent = progress.display_two;
    displayTwo.appendChild(storyTwo);
  }
}

async function loadStories() {
  try {
    //ask server for stories from progress in db
    const response = await fetch("/api/progress");
    const progress = await response.json();
    //send info to displayStories
    displayStories(progress);
  } catch (error) {
    console.error("couldnt load stories", error);
  }
}

//submit button
submitButton.addEventListener("click", async () => {
  const text = storyInput.value.trim();
  if (text === "") {
    return;
  }

  try {
    //send new story to server
    const response = await fetch("/api/stories", {
      //POST tells server we are submitting new info
      method: "POST",
      //in json format
      //convert
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: text }),
    });

    const progress = await response.json();

    //update story boxes with updated information/stories
    displayStories(progress);

    //clear input area
    storyInput.value = "";
  } catch (error) {
    console.error("couldnt save stories", error);
  }
});
