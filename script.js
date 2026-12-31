// GameHub – kleine Logik für dein Gaming-Profil
const games = [];

function addGame(name) {
  if (!name) return;
  games.push(name);
  renderGames();
}

function renderGames() {
  const list = document.getElementById("game-list");
  if (!list) return;
  list.innerHTML = "";
  games.forEach((game) => {
    const li = document.createElement("li");
    li.textContent = game;
    list.appendChild(li);
  });
  const count = document.getElementById("game-count");
  if (count) count.textContent = games.length;
}

// Chat mit Freunden – Nachrichten erscheinen direkt auf der Seite
function sendChatMessage() {
  const input = document.getElementById("chat-input");
  const messages = document.getElementById("chat-messages");
  if (!input || !messages) return;
  const text = input.value.trim();
  if (!text) return;
  const li = document.createElement("li");
  li.textContent = "Du: " + text;
  messages.appendChild(li);
  input.value = "";
}

const sendButton = document.getElementById("chat-send");
if (sendButton) sendButton.addEventListener("click", sendChatMessage);
const chatInput = document.getElementById("chat-input");
if (chatInput) chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") sendChatMessage();
});

// Kostenlose KI-API – Pollinations, ohne Key
// Einfach eine Frage stellen, die Antwort kommt direkt von der API.
async function askAI() {
  const input = document.getElementById("ai-input");
  const answer = document.getElementById("ai-answer");
  if (!input || !answer) return;
  const question = input.value.trim();
  if (!question) return;
  answer.textContent = "KI denkt nach...";
  try {
    const response = await fetch("https://text.pollinations.ai/" + encodeURIComponent(question));
    if (!response.ok) throw new Error("API-Fehler");
    answer.textContent = await response.text();
  } catch (error) {
    answer.textContent = "Die KI ist gerade nicht erreichbar. Versuch es später nochmal.";
  }
  input.value = "";
}

const aiButton = document.getElementById("ai-send");
if (aiButton) aiButton.addEventListener("click", askAI);
const aiInput = document.getElementById("ai-input");
if (aiInput) aiInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") askAI();
});

renderGames();
// Beispiel: so fügst du später ein Spiel hinzu
// addGame("Minecraft");
console.log("GameHub ist bereit!");
