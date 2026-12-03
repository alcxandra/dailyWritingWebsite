let words = [];

document.addEventListener("DOMContentLoaded", async () => {
  await loadData();
  showWords();
});

async function loadData() {
  const response = await fetch("data/csvWords.csv");
  const text = await response.text();
  words = text.trim().split(/\r?\n/);
}

function showWords() {
  const shuffledWords = [...words].sort(() => Math.random() - 0.5);
  const randomWords = shuffledWords.slice(0, 3);

  const container = document.getElementById("random-words");
  container.innerHTML = "";

  randomWords.forEach((word) => {
    const p = document.createElement("p");
    p.textContent = word;
    container.appendChild(p);
  });
}

//git pull
