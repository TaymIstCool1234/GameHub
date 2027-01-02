// GameHub – kleine Logik für dein Gaming-Profil
let games = [];
try { games = JSON.parse(localStorage.getItem("gamehub-games") || "[]"); if (!Array.isArray(games)) games = []; } catch (e) { games = []; }

function addGame(name) {
  if (!name) return;
  games.push(name);
  try { localStorage.setItem("gamehub-games", JSON.stringify(games)); } catch (e) {}
  renderGames();
}

// Profil bearbeiten – leeres Profil, das man selbst ausfüllen kann (gespeichert im Browser)
function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem("gamehub-profile") || "null");
    if (!saved) return;
    const nameEl = document.getElementById("profile-name");
    const bioEl = document.getElementById("profile-bio");
    if (saved.name && nameEl) nameEl.textContent = saved.name;
    if (saved.bio && bioEl) bioEl.textContent = saved.bio + (saved.fav ? " · Lieblingsspiel: " + saved.fav : "");
    const nameInput = document.getElementById("edit-name");
    const bioInput = document.getElementById("edit-bio");
    const favInput = document.getElementById("edit-fav");
    if (nameInput) nameInput.value = saved.name || "";
    if (bioInput) bioInput.value = saved.bio || "";
    if (favInput) favInput.value = saved.fav || "";
  } catch (e) {}
}

function saveProfile() {
  const name = (document.getElementById("edit-name") || {}).value || "";
  const bio = (document.getElementById("edit-bio") || {}).value || "";
  const fav = (document.getElementById("edit-fav") || {}).value || "";
  try { localStorage.setItem("gamehub-profile", JSON.stringify({ name: name.trim(), bio: bio.trim(), fav: fav.trim() })); } catch (e) {}
  const nameEl = document.getElementById("profile-name");
  const bioEl = document.getElementById("profile-bio");
  if (nameEl) nameEl.textContent = name.trim() || "Dein Profil";
  if (bioEl) bioEl.textContent = bio.trim() ? bio.trim() + (fav.trim() ? " · Lieblingsspiel: " + fav.trim() : "") : "Noch nichts eingetragen – leg dein Profil unten an.";
  const savedEl = document.getElementById("profile-saved");
  if (savedEl) savedEl.textContent = "Profil gespeichert.";
}

const saveProfileBtn = document.getElementById("save-profile-btn");
if (saveProfileBtn) saveProfileBtn.addEventListener("click", saveProfile);

// Spiel hinzufügen
const addGameBtn = document.getElementById("add-game-btn");
if (addGameBtn) addGameBtn.addEventListener("click", () => {
  const input = document.getElementById("game-input");
  if (!input) return;
  addGame(input.value.trim());
  input.value = "";
});
const gameInput = document.getElementById("game-input");
if (gameInput) gameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { addGame(event.target.value.trim()); event.target.value = ""; }
});

loadProfile();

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

// Kostenlose KI-API – Pollinations, ohne Key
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

// Supabase – Server + Anmeldung
const SUPABASE_URL = "https://ilnzbkylgjsrqtywunyy.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlsbnpia3lsZ2pzcnF0eXd1bnl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3MDM0NjgsImV4cCI6MjExNDI3OTQ2OH0.qG-RMIzl3oY-BOqZcjWnqC-SUojWLakNFExvS9L84JA";
const supabaseConfigured = SUPABASE_URL.startsWith("http") && SUPABASE_ANON_KEY !== "DEIN_SUPABASE_ANON_KEY";
const supabaseClient = supabaseConfigured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

function updateLoginVisibility(session) {
  document.body.classList.toggle("logged-in", !!session);
  if (session) loadChatMessages();
}

function setAuthStatus(text) {
  const status = document.getElementById("auth-status");
  if (status) status.textContent = text;
}

function getAuthCredentials() {
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  return { email, password };
}

async function signUp() {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet.");
  const { email, password } = getAuthCredentials();
  if (!email || !password) return setAuthStatus("Bitte E-Mail und Passwort eingeben.");
  const { error } = await supabaseClient.auth.signUp({ email, password });
  if (!error) {
    const nameInput = document.getElementById("auth-name");
    const chosenName = nameInput ? nameInput.value.trim() : "";
    if (chosenName) {
      try {
        const saved = JSON.parse(localStorage.getItem("gamehub-profile") || "{}");
        localStorage.setItem("gamehub-profile", JSON.stringify({ ...saved, name: chosenName }));
      } catch (e) {}
      const nameEl = document.getElementById("profile-name");
      if (nameEl) nameEl.textContent = chosenName;
      const editName = document.getElementById("edit-name");
      if (editName) editName.value = chosenName;
    }
  }
  setAuthStatus(error ? "Fehler bei Sign Up: " + error.message : "Account erstellt! Du bist jetzt angemeldet.");
}

async function signIn() {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet.");
  const { email, password } = getAuthCredentials();
  if (!email || !password) return setAuthStatus("Bitte E-Mail und Passwort eingeben.");
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  setAuthStatus(error ? "Fehler bei Sign In: " + error.message : "Angemeldet als " + (data.user && data.user.email));
}

async function logOut() {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet.");
  await supabaseClient.auth.signOut();
  setAuthStatus("Abgemeldet.");
}

// Anmeldung mit Google, Apple und Microsoft (PC)
// In Supabase unter Authentication > Providers müssen Google, Apple und Azure (Microsoft) aktiviert sein.
async function signInWithProvider(provider, name) {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet.");
  const { error } = await supabaseClient.auth.signInWithOAuth({ provider });
  if (error) setAuthStatus("Fehler bei " + name + ": " + error.message);
}

const signupBtn = document.getElementById("signup-btn");
if (signupBtn) signupBtn.addEventListener("click", signUp);
const signinBtn = document.getElementById("signin-btn");
if (signinBtn) signinBtn.addEventListener("click", signIn);
const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) logoutBtn.addEventListener("click", logOut);
const googleBtn = document.getElementById("google-btn");
if (googleBtn) googleBtn.addEventListener("click", () => signInWithProvider("google", "Google"));
const appleBtn = document.getElementById("apple-btn");
if (appleBtn) appleBtn.addEventListener("click", () => signInWithProvider("apple", "Apple"));
const microsoftBtn = document.getElementById("microsoft-btn");
if (microsoftBtn) microsoftBtn.addEventListener("click", () => signInWithProvider("azure", "Microsoft"));

// Chat mit Freunden – online in Supabase gespeichert
function addChatMessageToList(sender, text) {
  const messages = document.getElementById("chat-messages");
  if (!messages) return;
  const li = document.createElement("li");
  li.textContent = sender + ": " + text;
  messages.appendChild(li);
}

async function loadChatMessages() {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient.from("messages").select("user_email, content").order("created_at", { ascending: true }).limit(50);
  if (error || !data) return;
  data.forEach((row) => addChatMessageToList(row.user_email || "Freund", row.content));
}

async function sendChatMessage() {
  const input = document.getElementById("chat-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  if (!supabaseClient) {
    addChatMessageToList("Du", text);
    return;
  }
  const { data } = await supabaseClient.auth.getUser();
  const email = data && data.user ? data.user.email : "Gast";
  const { error } = await supabaseClient.from("messages").insert({ user_email: email, content: text });
  if (error) {
    addChatMessageToList("Du", text);
    return;
  }
  addChatMessageToList(email, text);
}

const sendButton = document.getElementById("chat-send");
if (sendButton) sendButton.addEventListener("click", sendChatMessage);
const chatInput = document.getElementById("chat-input");
if (chatInput) chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") sendChatMessage();
});

if (supabaseClient) {
  supabaseClient.auth.getSession().then(({ data }) => updateLoginVisibility(data && data.session));
  supabaseClient.auth.onAuthStateChange((_event, session) => updateLoginVisibility(session));
}
renderGames();
// Beispiel: so fügst du später ein Spiel hinzu
// addGame("Minecraft");
console.log("GameHub ist bereit!");

// Coins – Guthaben im Browser, kein echtes Geld
function getCoins() {
  try { return parseInt(localStorage.getItem("gamehub-coins") || "1000", 10) || 0; } catch (e) { return 0; }
}
function showCoins() {
  const el = document.getElementById("coins-balance");
  if (el) el.textContent = getCoins();
}
function buyPlan(plan, price) {
  const coins = getCoins();
  const el = document.getElementById("plans-status");
  if (coins < price) {
    if (el) el.textContent = "Nicht genug Coins für " + plan + " – du brauchst " + price + " Coins, hast aber nur " + coins + ".";
    return;
  }
  try { localStorage.setItem("gamehub-coins", String(coins - price)); } catch (e) {}
  try { localStorage.setItem("gamehub-plan", plan); } catch (e) {}
  showCoins();
  if (el) el.textContent = plan + " gekauft! Du hast jetzt " + (coins - price) + " Coins übrig.";
}
const plusBtn = document.getElementById("buy-plus-btn");
if (plusBtn) plusBtn.addEventListener("click", () => buyPlan("GameHub Plus", 500));
const unlimitedBtn = document.getElementById("buy-unlimited-btn");
if (unlimitedBtn) unlimitedBtn.addEventListener("click", () => buyPlan("GameHub Unlimited", 1000));
showCoins();
