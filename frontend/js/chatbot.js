// ============================================================
// PATHBOT CHATBOT (Backed by /api/chat + SQLite)
// ============================================================
const CHATBOT = (function () {
  const QUICK = [
    "What career after 12th MPC?",
    "How to prepare for NEET?",
    "JEE preparation tips",
    "Best careers with low budget",
    "Data Science career path",
    "Government job options",
    "CA career guidance",
    "After B.Tech what to do?"
  ];

  const sessionId = localStorage.getItem("pathfinder_chat_session") || (() => {
    const id = "sess_" + Math.random().toString(36).slice(2, 12);
    localStorage.setItem("pathfinder_chat_session", id);
    return id;
  })();

  function fmt(t) {
    return escapeHtml(t)
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n• /g, '\n<span style="color:var(--amber)">•</span> ')
      .replace(/\n/g, "<br/>");
  }

  const fab = document.getElementById("chatFab");
  const win = document.getElementById("chatWindow");
  const close = document.getElementById("chatClose");
  const msgs = document.getElementById("chatMessages");
  const inp = document.getElementById("chatInput");
  const send = document.getElementById("chatSend");
  const sugg = document.getElementById("chatSuggestions");
  const badge = document.getElementById("fabBadge");
  let isOpen = false, seen = false;

  function open() {
    isOpen = true;
    win.classList.add("open");
    fab.classList.add("open");
    badge.classList.add("hidden");
    seen = true;
    if (msgs.childElementCount === 0) {
      setTimeout(() => addBot("👋 Hi! I'm **PathBot**. Ask me anything about careers, entrance exams, colleges, or courses!"), 250);
      setTimeout(() => showSugg(), 600);
    }
    inp.focus();
  }

  function closeWin() {
    isOpen = false;
    win.classList.remove("open");
    fab.classList.remove("open");
  }

  fab.addEventListener("click", () => (isOpen ? closeWin() : open()));
  close.addEventListener("click", closeWin);

  function addMsg(html, type) {
    const w = document.createElement("div");
    w.className = `msg-wrap ${type}`;
    const time = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    if (type === "bot") {
      w.innerHTML = `<div class="msg-bot-icon">🤖</div><div><div class="msg-bubble">${html}</div><div class="msg-time">${time}</div></div>`;
    } else {
      w.innerHTML = `<div><div class="msg-bubble">${html}</div><div class="msg-time">${time}</div></div>`;
    }
    msgs.appendChild(w);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function addBot(t) { addMsg(fmt(t), "bot"); }
  function addTyping() {
    const w = document.createElement("div");
    w.className = "msg-wrap bot";
    w.id = "typing";
    w.innerHTML = `<div class="msg-bot-icon">🤖</div><div class="msg-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
    msgs.appendChild(w);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function rmTyping() {
    const e = document.getElementById("typing");
    if (e) e.remove();
  }

  function showSugg() {
    if (!sugg) return;
    sugg.innerHTML = "";
    [...QUICK].sort(() => Math.random() - 0.5).slice(0, 4).forEach((s) => {
      const b = document.createElement("button");
      b.className = "sugg-btn";
      b.textContent = s;
      b.addEventListener("click", () => {
        sendMsg(s);
        sugg.innerHTML = "";
      });
      sugg.appendChild(b);
    });
  }

  async function sendMsg(text) {
    const m = (text || inp.value).trim();
    if (!m) return;
    addMsg(escapeHtml(m), "user");
    inp.value = "";
    sugg.innerHTML = "";
    addTyping();
    try {
      const data = await API.chat(m, sessionId);
      rmTyping();
      addBot(data.reply);
    } catch {
      rmTyping();
      addBot("Sorry, I couldn't reach PathBot right now. Please try again.");
    }
  }

  send.addEventListener("click", () => sendMsg());
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMsg();
  });
  setTimeout(() => { if (!seen) badge.textContent = "1"; }, 3000);

  return { open, close: closeWin, send: sendMsg };
})();
