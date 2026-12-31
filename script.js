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
// Hier deine eigenen Werte aus Supabase eintragen:
// Supabase Dashboard > Project Settings > API > Project URL + anon public key
const SUPABASE_URL = "DEINE_SUPABASE_URL";
const SUPABASE_ANON_KEY = "DEIN_SUPABASE_ANON_KEY";
const supabaseConfigured = SUPABASE_URL.startsWith("http") && SUPABASE_ANON_KEY !== "DEIN_SUPABASE_ANON_KEY";
const supabaseClient = supabaseConfigured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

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
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet – trag oben in script.js deine URL und deinen anon Key ein.");
  const { email, password } = getAuthCredentials();
  if (!email || !password) return setAuthStatus("Bitte E-Mail und Passwort eingeben.");
  const { error } = await supabaseClient.auth.signUp({ email, password });
  setAuthStatus(error ? "Fehler bei Sign Up: " + error.message : "Account erstellt! Check deine E-Mails zur Bestätigung.");
}

async function signIn() {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet – trag oben in script.js deine URL und deinen anon Key ein.");
  const { email, password } = getAuthCredentials();
  if (!email || !password) return setAuthStatus("Bitte E-Mail und Passwort eingeben.");
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  setAuthStatus(error ? "Fehler bei Sign In: " + error.message : "Angemeldet als " + (data.user && data.user.email));
}

async function logOut() {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet – trag oben in script.js deine URL und deinen anon Key ein.");
  await supabaseClient.auth.signOut();
  setAuthStatus("Abgemeldet.");
}

// Anmeldung mit Google, Apple und Microsoft (PC)
// In Supabase unter Authentication > Providers müssen Google, Apple und Azure (Microsoft) aktiviert sein.
async function signInWithProvider(provider, name) {
  if (!supabaseClient) return setAuthStatus("Supabase noch nicht eingerichtet – trag oben in script.js deine URL und deinen anon Key ein.");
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
if (!supabaseConfigured) setAuthStatus("Supabase noch nicht eingerichtet – trag in script.js deine URL und deinen anon Key ein.");

// Chat mit Freunden – in Supabase gespeichert
// Tabelle in Supabase anlegen (SQL Editor):
// create table messages (id bigint generated always as identity primary key, user_email text, content text, created_at timestamptz default now());
// alter table messages enable row level security;
// create policy "Alle dürfen lesen" on messages for select using (true);
// create policy "Angemeldete dürfen schreiben" on messages for insert with check (auth.role() = 'authenticated');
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

loadChatMessages();
renderGames();
// Beispiel: so fügst du später ein Spiel hinzu
// addGame("Minecraft");
console.log("GameHub ist bereit!");
