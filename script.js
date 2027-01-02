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
    applyStatus(saved.status || "online");
    const statusSelect = document.getElementById("edit-status");
    if (statusSelect) statusSelect.value = saved.status || "online";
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
  const status = (document.getElementById("edit-status") || {}).value || "online";
  try { localStorage.setItem("gamehub-profile", JSON.stringify({ name: name.trim(), bio: bio.trim(), fav: fav.trim(), status: status })); } catch (e) {}
  applyStatus(status);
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
  const hint = document.getElementById("games-empty-hint");
  if (hint) hint.style.display = games.length ? "none" : "";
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

let currentSession = null;
let currentUserEmail = "";
let lastChatCount = 0;
try { lastChatCount = parseInt(localStorage.getItem("gamehub-last-chat-count") || "0", 10) || 0; } catch (e) { lastChatCount = 0; }

function updateLoginVisibility(session) {
  currentSession = session || null;
  currentUserEmail = session && session.user ? session.user.email : "";
  document.body.classList.toggle("logged-in", !!session);
  if (session) {
    loadChatMessages();
    updateDashboard();
    renderFriends();
    renderCommunity();
    renderNotifications();
    updateDmSelect();
  }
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
  const list = document.getElementById("chat-messages");
  if (list) list.innerHTML = "";
  let visibleCount = 0;
  data.forEach((row) => {
    const content = row.content || "";
    if (content.indexOf("FRIEND_REQUEST:") === 0 || content.indexOf("FRIEND_ACCEPT:") === 0) {
      handleFriendMarker(content);
      return;
    }
    visibleCount++;
    addChatMessageToList(row.user_email || "Freund", content);
  });
  const dashMsg = document.getElementById("dash-messages");
  if (dashMsg) dashMsg.textContent = visibleCount;
  if (lastChatCount > 0 && visibleCount > lastChatCount) {
    addNotification((visibleCount - lastChatCount) + " neue Nachricht(en) im Gruppenchat.");
  }
  lastChatCount = visibleCount;
  try { localStorage.setItem("gamehub-last-chat-count", String(visibleCount)); } catch (e) {}
}

async function sendChatMessage() {
  const input = document.getElementById("chat-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  if (!currentSession) {
    setAuthStatus("Bitte melde dich zuerst an, um zu schreiben.");
    return;
  }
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
  setInterval(() => { if (currentSession) loadChatMessages(); }, 30000);
}
renderGames();
// Beispiel: so fügst du später ein Spiel hinzu
// addGame("Minecraft");
console.log("GameHub ist bereit!");

// Coins – Guthaben im Browser, kein echtes Geld
function getCoins() {
  try { return parseInt(localStorage.getItem("gamehub-coins") || "500", 10) || 0; } catch (e) { return 0; }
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
  addNotification(plan + " gekauft! Du hast jetzt " + (coins - price) + " Coins übrig.");
  updateDashboard();
}
const plusBtn = document.getElementById("buy-plus-btn");
if (plusBtn) plusBtn.addEventListener("click", () => buyPlan("GameHub Plus", 200));
const unlimitedBtn = document.getElementById("buy-unlimited-btn");
if (unlimitedBtn) unlimitedBtn.addEventListener("click", () => buyPlan("GameHub Unlimited", 500));
showCoins();

// --- GameHub Community-Upgrade ---

// Mein Name (Profilname oder E-Mail-Anfang)
function myName() {
  try {
    const saved = JSON.parse(localStorage.getItem("gamehub-profile") || "null");
    if (saved && saved.name) return saved.name;
  } catch (e) {}
  if (currentUserEmail) return currentUserEmail.split("@")[0];
  return "Spieler";
}

// Gaming-Status anzeigen
function statusLabel(status) {
  return { online: "Online", playing: "Spielt gerade", away: "Abwesend", offline: "Offline" }[status] || "Online";
}
function applyStatus(status) {
  const safe = statusLabel(status) ? status : "online";
  const dot = document.getElementById("status-dot");
  const text = document.getElementById("status-text");
  if (dot) dot.className = "status-dot " + (["online", "playing", "away", "offline"].indexOf(status) >= 0 ? status : "online");
  if (text) text.textContent = statusLabel(status);
  const dash = document.getElementById("dash-status");
  if (dash) dash.textContent = statusLabel(status);
}

// Benachrichtigungen (im Browser gespeichert)
function loadNotifs() {
  try { const n = JSON.parse(localStorage.getItem("gamehub-notifications") || "[]"); return Array.isArray(n) ? n : []; } catch (e) { return []; }
}
function saveNotifs(list) { try { localStorage.setItem("gamehub-notifications", JSON.stringify(list.slice(0, 30))); } catch (e) {} }
function addNotification(text) {
  const list = loadNotifs();
  list.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), text: text, time: new Date().toLocaleString("de-DE"), read: false });
  saveNotifs(list);
  renderNotifications();
}
function renderNotifications() {
  const listEl = document.getElementById("notif-list");
  const badge = document.getElementById("notif-count");
  const empty = document.getElementById("notif-empty-hint");
  const list = loadNotifs();
  const unread = list.filter((n) => !n.read).length;
  if (badge) {
    badge.style.display = unread ? "flex" : "none";
    badge.textContent = unread;
  }
  if (empty) empty.style.display = list.length ? "none" : "";
  if (!listEl) return;
  listEl.innerHTML = "";
  list.forEach((n) => {
    const li = document.createElement("li");
    if (!n.read) li.className = "unread";
    li.textContent = n.text;
    const small = document.createElement("small");
    small.textContent = n.time || "";
    li.appendChild(small);
    listEl.appendChild(li);
  });
}

// Freunde + Freundschaftsanfragen (im Browser gespeichert, Anfragen zusätzlich online über den Chat-Server)
function loadFriendStore() {
  try { const s = JSON.parse(localStorage.getItem("gamehub-friends") || "null"); if (s && Array.isArray(s.friends)) return s; } catch (e) {}
  return { friends: [], incoming: [], outgoing: [] };
}
function saveFriendStore(s) { try { localStorage.setItem("gamehub-friends", JSON.stringify(s)); } catch (e) {} }
function renderFriends() {
  const store = loadFriendStore();
  const listEl = document.getElementById("friend-list");
  const reqEl = document.getElementById("friend-requests");
  const outEl = document.getElementById("friend-outgoing");
  const countEl = document.getElementById("friend-count");
  if (countEl) countEl.textContent = store.friends.length + " / " + (store.friends.length + store.incoming.length + store.outgoing.length);
  const emptyF = document.getElementById("friends-empty-hint");
  const emptyR = document.getElementById("requests-empty-hint");
  const emptyO = document.getElementById("outgoing-empty-hint");
  if (emptyF) emptyF.style.display = store.friends.length ? "none" : "";
  if (emptyR) emptyR.style.display = store.incoming.length ? "none" : "";
  if (emptyO) emptyO.style.display = store.outgoing.length ? "none" : "";
  if (listEl) {
    listEl.innerHTML = "";
    store.friends.forEach((name) => {
      const li = document.createElement("li");
      li.className = "friend-row";
      const span = document.createElement("span");
      span.className = "friend-name";
      span.textContent = name;
      const dmBtn = document.createElement("button");
      dmBtn.type = "button"; dmBtn.className = "mini-btn"; dmBtn.textContent = "Chat";
      dmBtn.addEventListener("click", () => openDm(name));
      const rmBtn = document.createElement("button");
      rmBtn.type = "button"; rmBtn.className = "mini-btn decline"; rmBtn.textContent = "Entfernen";
      rmBtn.addEventListener("click", () => removeFriend(name));
      li.appendChild(span); li.appendChild(dmBtn); li.appendChild(rmBtn);
      listEl.appendChild(li);
    });
  }
  if (reqEl) {
    reqEl.innerHTML = "";
    store.incoming.forEach((name) => {
      const li = document.createElement("li");
      li.className = "friend-row";
      const span = document.createElement("span");
      span.className = "friend-name";
      span.textContent = name + " möchte dein Freund sein.";
      const okBtn = document.createElement("button");
      okBtn.type = "button"; okBtn.className = "mini-btn accept"; okBtn.textContent = "Annehmen";
      okBtn.addEventListener("click", () => acceptFriendRequest(name));
      const noBtn = document.createElement("button");
      noBtn.type = "button"; noBtn.className = "mini-btn decline"; noBtn.textContent = "Ablehnen";
      noBtn.addEventListener("click", () => declineFriendRequest(name));
      li.appendChild(span); li.appendChild(okBtn); li.appendChild(noBtn);
      reqEl.appendChild(li);
    });
  }
  if (outEl) {
    outEl.innerHTML = "";
    store.outgoing.forEach((name) => {
      const li = document.createElement("li");
      li.className = "friend-row";
      const span = document.createElement("span");
      span.className = "friend-name";
      span.textContent = name + " (wartet auf Antwort)";
      const wdBtn = document.createElement("button");
      wdBtn.type = "button"; wdBtn.className = "mini-btn"; wdBtn.textContent = "Zurückziehen";
      wdBtn.addEventListener("click", () => withdrawRequest(name));
      li.appendChild(span); li.appendChild(wdBtn);
      outEl.appendChild(li);
    });
  }
  updateDashboard();
  updateDmSelect();
}
async function sendFriendRequestByName(name) {
  name = (name || "").trim();
  const statusEl = document.getElementById("friend-status");
  if (!name) { if (statusEl) statusEl.textContent = "Bitte gib einen Namen ein."; return; }
  if (name === myName()) { if (statusEl) statusEl.textContent = "Du kannst dir selbst keine Anfrage schicken."; return; }
  const store = loadFriendStore();
  if (store.friends.indexOf(name) >= 0) { if (statusEl) statusEl.textContent = name + " ist schon dein Freund."; return; }
  if (store.outgoing.indexOf(name) >= 0) { if (statusEl) statusEl.textContent = "Du hast " + name + " schon eine Anfrage geschickt."; return; }
  store.outgoing.push(name);
  saveFriendStore(store);
  renderFriends();
  if (statusEl) statusEl.textContent = "Anfrage an " + name + " gesendet.";
  if (supabaseClient && currentSession) {
    try { await supabaseClient.from("messages").insert({ user_email: currentUserEmail, content: "FRIEND_REQUEST:" + myName() + ":" + name }); } catch (e) {}
  }
}
function acceptFriendRequest(name) {
  const store = loadFriendStore();
  store.incoming = store.incoming.filter((n) => n !== name);
  if (store.friends.indexOf(name) < 0) store.friends.push(name);
  saveFriendStore(store);
  renderFriends();
  addNotification("Du bist jetzt mit " + name + " befreundet.");
  if (supabaseClient && currentSession) {
    supabaseClient.from("messages").insert({ user_email: currentUserEmail, content: "FRIEND_ACCEPT:" + myName() + ":" + name }).then(() => {}).catch(() => {});
  }
}
function declineFriendRequest(name) {
  const store = loadFriendStore();
  store.incoming = store.incoming.filter((n) => n !== name);
  saveFriendStore(store);
  renderFriends();
}
function withdrawRequest(name) {
  const store = loadFriendStore();
  store.outgoing = store.outgoing.filter((n) => n !== name);
  saveFriendStore(store);
  renderFriends();
}
function removeFriend(name) {
  const store = loadFriendStore();
  store.friends = store.friends.filter((n) => n !== name);
  saveFriendStore(store);
  renderFriends();
}
// Freundschafts-Marker aus dem Gruppenchat verarbeiten
function handleFriendMarker(content) {
  const parts = content.split(":");
  const kind = parts[0];
  const from = parts[1] || "";
  const to = parts[2] || "";
  const me = myName();
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem("gamehub-seen-requests") || "[]"); } catch (e) { seen = []; }
  const key = content;
  if (kind === "FRIEND_REQUEST" && to === me && from !== me) {
    const store = loadFriendStore();
    if (store.incoming.indexOf(from) < 0 && store.friends.indexOf(from) < 0) {
      store.incoming.push(from);
      saveFriendStore(store);
      renderFriends();
    }
    if (seen.indexOf(key) < 0) {
      seen.push(key);
      try { localStorage.setItem("gamehub-seen-requests", JSON.stringify(seen)); } catch (e) {}
      addNotification("Neue Freundschaftsanfrage von " + from + ".");
    }
  }
  if (kind === "FRIEND_ACCEPT" && to === me && from !== me) {
    const store = loadFriendStore();
    store.outgoing = store.outgoing.filter((n) => n !== from);
    if (store.friends.indexOf(from) < 0) store.friends.push(from);
    saveFriendStore(store);
    renderFriends();
    if (seen.indexOf(key) < 0) {
      seen.push(key);
      try { localStorage.setItem("gamehub-seen-requests", JSON.stringify(seen)); } catch (e) {}
      addNotification(from + " hat deine Freundschaftsanfrage angenommen.");
    }
  }
}

// Privatchat (1:1, auf diesem Gerät gespeichert)
let dmCurrentFriend = "";
function updateDmSelect() {
  const sel = document.getElementById("dm-friend-select");
  if (!sel) return;
  const store = loadFriendStore();
  sel.innerHTML = "";
  if (!store.friends.length) {
    const opt = document.createElement("option");
    opt.value = ""; opt.textContent = "Noch keine Freunde";
    sel.appendChild(opt);
    return;
  }
  store.friends.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name; opt.textContent = name;
    sel.appendChild(opt);
  });
  if (dmCurrentFriend) sel.value = dmCurrentFriend;
}
function loadDmMessages(name) {
  try { const m = JSON.parse(localStorage.getItem("gamehub-dm-" + name) || "[]"); return Array.isArray(m) ? m : []; } catch (e) { return []; }
}
function renderDm() {
  const listEl = document.getElementById("dm-messages");
  const title = document.getElementById("dm-title");
  if (title) title.textContent = dmCurrentFriend ? "Privatchat mit " + dmCurrentFriend : "Wähle einen Freund aus.";
  if (!listEl) return;
  listEl.innerHTML = "";
  if (!dmCurrentFriend) return;
  loadDmMessages(dmCurrentFriend).forEach((m) => {
    const li = document.createElement("li");
    li.textContent = m.from + ": " + m.text;
    listEl.appendChild(li);
  });
}
function openDm(name) {
  dmCurrentFriend = name;
  showChatTab("dm");
  updateDmSelect();
  renderDm();
}
function sendDm() {
  const input = document.getElementById("dm-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text || !dmCurrentFriend) return;
  input.value = "";
  const msgs = loadDmMessages(dmCurrentFriend);
  msgs.push({ from: "Du", text: text, time: new Date().toLocaleString("de-DE") });
  try { localStorage.setItem("gamehub-dm-" + dmCurrentFriend, JSON.stringify(msgs.slice(-100))); } catch (e) {}
  renderDm();
}
function showChatTab(which) {
  const groupBtn = document.getElementById("tab-group-btn");
  const dmBtn = document.getElementById("tab-dm-btn");
  const groupPanel = document.getElementById("group-chat-panel");
  const dmPanel = document.getElementById("dm-panel");
  if (groupBtn) groupBtn.classList.toggle("active", which === "group");
  if (dmBtn) dmBtn.classList.toggle("active", which === "dm");
  if (groupPanel) groupPanel.style.display = which === "group" ? "" : "none";
  if (dmPanel) dmPanel.style.display = which === "dm" ? "" : "none";
}

// Community-Beiträge (auf diesem Gerät gespeichert)
function loadCommunityPosts() {
  try { const p = JSON.parse(localStorage.getItem("gamehub-community") || "[]"); return Array.isArray(p) ? p : []; } catch (e) { return []; }
}
function renderCommunity() {
  const listEl = document.getElementById("community-posts");
  const empty = document.getElementById("community-empty-hint");
  const posts = loadCommunityPosts();
  if (empty) empty.style.display = posts.length ? "none" : "";
  if (!listEl) return;
  listEl.innerHTML = "";
  posts.forEach((p) => {
    const li = document.createElement("li");
    li.textContent = p.author + ": " + p.text;
    const small = document.createElement("small");
    small.textContent = p.time || "";
    li.appendChild(small);
    listEl.appendChild(li);
  });
}
function postCommunity() {
  const input = document.getElementById("community-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  const posts = loadCommunityPosts();
  posts.unshift({ author: myName(), text: text, time: new Date().toLocaleString("de-DE") });
  try { localStorage.setItem("gamehub-community", JSON.stringify(posts.slice(0, 50))); } catch (e) {}
  renderCommunity();
}

// Spieler suchen (Freunde, Community-Mitglieder, Spiele)
function searchPlayers() {
  const input = document.getElementById("search-input");
  const listEl = document.getElementById("search-results");
  const empty = document.getElementById("search-empty-hint");
  if (!input || !listEl) return;
  const q = input.value.trim().toLowerCase();
  listEl.innerHTML = "";
  if (!q) { if (empty) { empty.style.display = ""; empty.textContent = "Bitte gib einen Suchbegriff ein."; } return; }
  if (empty) empty.style.display = "none";
  const store = loadFriendStore();
  const results = [];
  store.friends.forEach((name) => { if (name.toLowerCase().indexOf(q) >= 0) results.push({ name: name, type: "Freund" }); });
  loadCommunityPosts().forEach((p) => {
    if (p.author && p.author.toLowerCase().indexOf(q) >= 0 && !results.some((r) => r.name === p.author)) results.push({ name: p.author, type: "Community-Mitglied" });
  });
  games.forEach((g) => { if (g.toLowerCase().indexOf(q) >= 0) results.push({ name: g, type: "Spiel" }); });
  if (!results.length) {
    if (empty) { empty.style.display = ""; empty.textContent = "Keine Ergebnisse für '" + input.value.trim() + "'."; }
    return;
  }
  results.forEach((r) => {
    const li = document.createElement("li");
    li.className = "friend-row";
    const span = document.createElement("span");
    span.className = "friend-name";
    span.textContent = r.name;
    const small = document.createElement("small");
    small.textContent = r.type;
    li.appendChild(span); li.appendChild(small);
    if (r.type !== "Spiel") {
      if (store.friends.indexOf(r.name) >= 0) {
        const dmBtn = document.createElement("button");
        dmBtn.type = "button"; dmBtn.className = "mini-btn"; dmBtn.textContent = "Privatchat";
        dmBtn.addEventListener("click", () => openDm(r.name));
        li.appendChild(dmBtn);
      } else {
        const reqBtn = document.createElement("button");
        reqBtn.type = "button"; reqBtn.className = "mini-btn accept"; reqBtn.textContent = "Anfrage senden";
        reqBtn.addEventListener("click", () => { sendFriendRequestByName(r.name); reqBtn.textContent = "Gesendet"; reqBtn.disabled = true; });
        li.appendChild(reqBtn);
      }
    }
    listEl.appendChild(li);
  });
}

// Dashboard aktualisieren
function updateDashboard() {
  const dashName = document.getElementById("dash-name");
  if (dashName) dashName.textContent = myName();
  const dashCoins = document.getElementById("dash-coins");
  if (dashCoins) dashCoins.textContent = getCoins();
  const dashGames = document.getElementById("dash-games");
  if (dashGames) dashGames.textContent = games.length;
  const dashFriends = document.getElementById("dash-friends");
  if (dashFriends) dashFriends.textContent = loadFriendStore().friends.length;
  const dashPlan = document.getElementById("dash-plan");
  if (dashPlan) { try { dashPlan.textContent = localStorage.getItem("gamehub-plan") || "Kein Plan"; } catch (e) { dashPlan.textContent = "Kein Plan"; } }
}

// Buttons verdrahten
const friendRequestBtn = document.getElementById("friend-request-btn");
if (friendRequestBtn) friendRequestBtn.addEventListener("click", () => {
  const input = document.getElementById("friend-input");
  if (!input) return;
  sendFriendRequestByName(input.value);
  input.value = "";
});
const friendInput = document.getElementById("friend-input");
if (friendInput) friendInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { sendFriendRequestByName(event.target.value); event.target.value = ""; }
});
const tabGroupBtn = document.getElementById("tab-group-btn");
if (tabGroupBtn) tabGroupBtn.addEventListener("click", () => showChatTab("group"));
const tabDmBtn = document.getElementById("tab-dm-btn");
if (tabDmBtn) tabDmBtn.addEventListener("click", () => showChatTab("dm"));
const dmOpenBtn = document.getElementById("dm-open-btn");
if (dmOpenBtn) dmOpenBtn.addEventListener("click", () => {
  const sel = document.getElementById("dm-friend-select");
  if (sel && sel.value) openDm(sel.value);
});
const dmSendBtn = document.getElementById("dm-send-btn");
if (dmSendBtn) dmSendBtn.addEventListener("click", sendDm);
const dmInput = document.getElementById("dm-input");
if (dmInput) dmInput.addEventListener("keydown", (event) => { if (event.key === "Enter") sendDm(); });
const communityPostBtn = document.getElementById("community-post-btn");
if (communityPostBtn) communityPostBtn.addEventListener("click", postCommunity);
const communityInput = document.getElementById("community-input");
if (communityInput) communityInput.addEventListener("keydown", (event) => { if (event.key === "Enter") postCommunity(); });
const searchBtn = document.getElementById("search-btn");
if (searchBtn) searchBtn.addEventListener("click", searchPlayers);
const searchInput = document.getElementById("search-input");
if (searchInput) searchInput.addEventListener("keydown", (event) => { if (event.key === "Enter") searchPlayers(); });
const heroSignupBtn = document.getElementById("hero-signup-btn");
if (heroSignupBtn) heroSignupBtn.addEventListener("click", () => { const el = document.getElementById("auth"); if (el) el.scrollIntoView({ behavior: "smooth" }); });
const heroNewsBtn = document.getElementById("hero-news-btn");
if (heroNewsBtn) heroNewsBtn.addEventListener("click", () => { const el = document.getElementById("news"); if (el) el.scrollIntoView({ behavior: "smooth" }); });
const notifBell = document.getElementById("notif-bell");
if (notifBell) notifBell.addEventListener("click", () => {
  const panel = document.getElementById("notif-panel");
  if (!panel) return;
  const open = panel.style.display === "none";
  panel.style.display = open ? "" : "none";
  if (open) renderNotifications();
});
const notifReadAll = document.getElementById("notif-read-all");
if (notifReadAll) notifReadAll.addEventListener("click", () => {
  const list = loadNotifs();
  list.forEach((n) => { n.read = true; });
  saveNotifs(list);
  renderNotifications();
});
const clearDataBtn = document.getElementById("clear-data-btn");
if (clearDataBtn) clearDataBtn.addEventListener("click", () => {
  if (!window.confirm("Wirklich alle lokalen GameHub-Daten auf diesem Gerät löschen? Dein Konto bleibt bestehen.")) return;
  const keys = ["gamehub-profile", "gamehub-games", "gamehub-coins", "gamehub-plan", "gamehub-friends", "gamehub-community", "gamehub-notifications", "gamehub-seen-requests", "gamehub-last-chat-count"];
  keys.forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
  try {
    const dmKeys = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("gamehub-dm-") === 0) dmKeys.push(k); }
    dmKeys.forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
  const statusEl = document.getElementById("clear-data-status");
  if (statusEl) statusEl.textContent = "Lokale Daten gelöscht. Die Seite lädt neu.";
  setTimeout(() => window.location.reload(), 800);
});
// Navigation: Links zu Bereichen nach dem Anmelden brauchen erst eine Anmeldung
document.querySelectorAll(".nav-links a[data-needs-login]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (!currentSession) {
      event.preventDefault();
      const el = document.getElementById("auth");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      setAuthStatus("Bitte melde dich zuerst an, um diesen Bereich zu sehen.");
    }
  });
});

// Startzustand
renderFriends();
renderCommunity();
renderNotifications();
updateDashboard();
updateDmSelect();
applyStatus((function () { try { const s = JSON.parse(localStorage.getItem("gamehub-profile") || "null"); return s && s.status ? s.status : "online"; } catch (e) { return "online"; } })());
