// ============================================================
// SPA ROUTER, DIRECTORY EXPLORER, HISTORY & ANIMATIONS
// ============================================================
let currentPage = "home";
let currentExploreTab = "colleges";

function showPage(page) {
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add("active");
  currentPage = page;
  window.scrollTo(0, 0);

  const navLinks = document.getElementById("navLinks");
  if (navLinks) navLinks.classList.remove("open");

  if (page === "results") initResults();
  if (page === "explore") switchExploreTab(currentExploreTab);
  if (page === "history") loadHistoryPage();
}

function startQuiz(stage) {
  showPage("quiz");
  setTimeout(() => initForm(stage), 80);
}

async function refreshStats() {
  try {
    const s = await API.getStats();
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set("statCareers", s.careers);
    set("statColleges", s.colleges);
    set("statCourses", s.courses);
    set("statReports", s.reports);
  } catch {
    // Keep defaults
  }
}

// ------------------------------------------------------------
// EXPLORE DIRECTORY (Live SQL Queries)
// ------------------------------------------------------------
function switchExploreTab(tab) {
  currentExploreTab = tab;
  document.querySelectorAll(".explore-tabs .filter-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  if (tab === "colleges") renderExploreColleges();
  if (tab === "careers") renderExploreCareers();
  if (tab === "courses") renderExploreCourses();
}

async function renderExploreColleges() {
  const wrap = document.getElementById("exploreContent");
  wrap.innerHTML = `
    <div class="college-filters">
      <input type="text" class="search-box" id="expColSearch" placeholder="🔍 Search college, city, exam, or course…"/>
      <select class="filter-select" id="expColState">
        <option value="">All States</option>
        ${STATES_LIST.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("")}
      </select>
      <select class="filter-select" id="expColStream">
        <option value="all">All Streams</option>
        <option value="MPC">MPC (Engineering)</option>
        <option value="BiPC">BiPC (Medical)</option>
        <option value="Commerce">Commerce</option>
        <option value="Arts">Arts</option>
      </select>
      <select class="filter-select" id="expColBudget">
        <option value="">Any Budget</option>
        <option value="1">Very Low (&lt; ₹50K)</option>
        <option value="2">Low (Govt/Subsidised)</option>
        <option value="3">Mid (2–4 LPA)</option>
        <option value="4">High (4–8 LPA)</option>
      </select>
    </div>
    <p id="expColCount" style="color:var(--text3);font-size:0.85rem;margin-bottom:14px"></p>
    <div class="college-table-wrap" id="expColTable"><div class="loading-spinner"><div class="spinner"></div></div></div>`;

  const load = async () => {
    const params = {};
    const q = document.getElementById("expColSearch").value.trim();
    const state = document.getElementById("expColState").value;
    const stream = document.getElementById("expColStream").value;
    const maxBudget = document.getElementById("expColBudget").value;
    if (q) params.q = q;
    if (state) params.state = state;
    if (stream !== "all") params.stream = stream;
    if (maxBudget) params.max_budget = maxBudget;

    const data = await API.getColleges(params);
    document.getElementById("expColCount").textContent = `Showing ${data.count} college${data.count === 1 ? "" : "s"}`;
    const tableWrap = document.getElementById("expColTable");
    if (!data.colleges.length) {
      tableWrap.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text2)">No colleges match those filters.</div>`;
      return;
    }
    tableWrap.innerHTML = `<table>
      <thead><tr><th>College</th><th>Location</th><th>Type</th><th>Entrance</th><th>Budget</th><th>Rating</th><th>Courses</th></tr></thead>
      <tbody>${data.colleges.map((c) => `
        <tr>
          <td class="college-name">${escapeHtml(c.name)}</td>
          <td>${escapeHtml(c.location)}, ${escapeHtml(c.state)}</td>
          <td>${escapeHtml(c.type)}</td>
          <td style="font-size:0.78rem">${escapeHtml(c.jeeType || "—")}</td>
          <td><span class="budget-badge ${c.budgetNum <= 2 ? "budget-low" : c.budgetNum === 3 ? "budget-mid" : "budget-high"}">${escapeHtml(c.budget)}</span></td>
          <td>${"★".repeat(c.rating || 3)}${"☆".repeat(5 - (c.rating || 3))}</td>
          <td style="font-size:0.78rem;color:var(--text3)">${escapeHtml((c.courses || []).slice(0, 3).join(", "))}</td>
        </tr>`).join("")}
      </tbody>
    </table>`;
  };

  let debounce;
  document.getElementById("expColSearch").addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(load, 220);
  });
  ["expColState", "expColStream", "expColBudget"].forEach((id) => {
    document.getElementById(id).addEventListener("change", load);
  });
  load();
}

async function renderExploreCareers() {
  const wrap = document.getElementById("exploreContent");
  wrap.innerHTML = `
    <div class="college-filters">
      <input type="text" class="search-box" id="expCarSearch" placeholder="🔍 Search career, skill, or field…"/>
      <select class="filter-select" id="expCarStream">
        <option value="all">All Streams</option>
        <option value="MPC">MPC</option>
        <option value="BiPC">BiPC</option>
        <option value="Commerce">Commerce</option>
        <option value="Arts">Arts</option>
      </select>
    </div>
    <p id="expCarCount" style="color:var(--text3);font-size:0.85rem;margin-bottom:14px"></p>
    <div class="career-cards" id="expCarGrid"><div class="loading-spinner"><div class="spinner"></div></div></div>`;

  const load = async () => {
    const params = {};
    const q = document.getElementById("expCarSearch").value.trim();
    const stream = document.getElementById("expCarStream").value;
    if (q) params.q = q;
    if (stream !== "all") params.stream = stream;

    const data = await API.getCareers(params);
    document.getElementById("expCarCount").textContent = `Showing ${data.count} career path${data.count === 1 ? "" : "s"}`;
    const grid = document.getElementById("expCarGrid");
    if (!data.careers.length) {
      grid.innerHTML = `<div style="padding:40px;color:var(--text2)">No careers found.</div>`;
      return;
    }
    grid.innerHTML = data.careers.map((c) => `
      <div class="career-card">
        <div class="career-card-icon">${escapeHtml(c.icon)}</div>
        <h3>${escapeHtml(c.name)}</h3>
        <p>${escapeHtml(c.description)}</p>
        <div class="career-card-meta">
          <span class="meta-tag green">💰 ${escapeHtml(c.salary)}</span>
          <span class="meta-tag amber">📈 ${escapeHtml(c.growth)}</span>
          <span class="meta-tag">${escapeHtml(c.duration)}</span>
          <span class="meta-tag blue">🏢 ${escapeHtml(c.field)}</span>
        </div>
        <div style="margin-top:12px;font-size:0.8rem;color:var(--text3)">Skills: ${escapeHtml((c.skills || []).join(" · "))}</div>
      </div>`).join("");
  };

  let debounce;
  document.getElementById("expCarSearch").addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(load, 220);
  });
  document.getElementById("expCarStream").addEventListener("change", load);
  load();
}

async function renderExploreCourses() {
  const wrap = document.getElementById("exploreContent");
  wrap.innerHTML = `
    <div class="college-filters">
      <input type="text" class="search-box" id="expCrsSearch" placeholder="🔍 Search course or platform…"/>
      <select class="filter-select" id="expCrsLevel">
        <option value="all">All Levels</option>
        <option value="beginner">Beginner</option>
        <option value="intermediate">Intermediate</option>
        <option value="advanced">Advanced</option>
      </select>
    </div>
    <p id="expCrsCount" style="color:var(--text3);font-size:0.85rem;margin-bottom:14px"></p>
    <div class="course-cards" id="expCrsGrid"><div class="loading-spinner"><div class="spinner"></div></div></div>`;

  const load = async () => {
    const params = {};
    const q = document.getElementById("expCrsSearch").value.trim();
    const level = document.getElementById("expCrsLevel").value;
    if (q) params.q = q;
    if (level !== "all") params.level = level;

    const data = await API.getCourses(params);
    document.getElementById("expCrsCount").textContent = `Showing ${data.count} course${data.count === 1 ? "" : "s"}`;
    const grid = document.getElementById("expCrsGrid");
    if (!data.courses.length) {
      grid.innerHTML = `<div style="padding:40px;color:var(--text2)">No courses found.</div>`;
      return;
    }
    grid.innerHTML = data.courses.map((c) => `
      <div class="course-card">
        <div class="course-platform">${escapeHtml(c.platform)}</div>
        <h4>${escapeHtml(c.title)}</h4>
        <p>${escapeHtml(c.description)}</p>
        <div class="course-meta">
          <span class="course-level">${escapeHtml(c.level)}</span>
          <span class="course-level">⏱ ${escapeHtml(c.duration)}</span>
        </div>
      </div>`).join("");
  };

  let debounce;
  document.getElementById("expCrsSearch").addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(load, 220);
  });
  document.getElementById("expCrsLevel").addEventListener("change", load);
  load();
}

// ------------------------------------------------------------
// SAVED REPORTS HISTORY (Persisted in SQLite)
// ------------------------------------------------------------
async function loadHistoryPage() {
  const wrap = document.getElementById("historyContent");
  wrap.innerHTML = `<div class="loading-spinner"><div class="spinner"></div><p style="color:var(--text2)">Loading saved reports…</p></div>`;
  try {
    const data = await API.getReports();
    if (!data.reports || !data.reports.length) {
      wrap.innerHTML = `<div class="empty-state"><div style="font-size:2.5rem;margin-bottom:12px">📭</div><h2>No Saved Reports Yet</h2><p style="color:var(--text2);margin:12px 0 24px">Complete the PathFinder quiz to generate and save your first personalised report.</p><button class="btn-primary" onclick="showPage('quiz')">Take the Quiz →</button></div>`;
      return;
    }
    wrap.innerHTML = `<div class="history-grid">${data.reports.map((r) => `
      <div class="history-card">
        <div class="history-card-top">
          <div>
            <h3>${escapeHtml(r.topCareerIcon)} ${escapeHtml(r.name)}</h3>
            <div style="font-size:0.82rem;color:var(--text3)">ID: ${escapeHtml(r.id)} • ${new Date(r.createdAt).toLocaleString("en-IN")}</div>
          </div>
          <span class="meta-tag amber">${r.matchScore || 0}% match</span>
        </div>
        <div style="font-size:0.9rem;color:var(--text2)">Top Pick: <strong style="color:var(--text)">${escapeHtml(r.topCareer)}</strong></div>
        <div class="career-card-meta">
          <span class="meta-tag">${escapeHtml(STAGE_LABELS[r.stage] || r.stage)}</span>
          <span class="meta-tag">${escapeHtml(r.stream)}</span>
          <span class="meta-tag">📍 ${escapeHtml(r.location)}</span>
        </div>
        <div class="history-card-actions">
          <button class="btn-primary" style="padding:8px 16px;font-size:0.84rem" onclick="openSavedReport('${escapeHtml(r.id)}')">View Report →</button>
          <button class="btn-danger" onclick="removeSavedReport('${escapeHtml(r.id)}')">Delete</button>
        </div>
      </div>`).join("")}</div>`;
  } catch (err) {
    wrap.innerHTML = `<div class="empty-state"><h2>Unable to load reports</h2><p style="color:var(--text2)">${escapeHtml(err.message)}</p></div>`;
  }
}

async function openSavedReport(id) {
  try {
    const rec = await API.getReport(id);
    window.latestReport = rec;
    localStorage.setItem("pathfinder_last_report_id", id);
    showPage("results");
  } catch {
    showNotif("Report not found.", "error");
  }
}

async function removeSavedReport(id) {
  try {
    await API.deleteReport(id);
    showNotif("Report deleted.");
    loadHistoryPage();
    refreshStats();
  } catch {
    showNotif("Could not delete report.", "error");
  }
}

// ------------------------------------------------------------
// NAVBAR & SCROLL ANIMATIONS
// ------------------------------------------------------------
window.addEventListener("scroll", () => {
  const nb = document.getElementById("navbar");
  if (nb) nb.classList[window.scrollY > 40 ? "add" : "remove"]("scrolled");
}, { passive: true });

const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("navLinks");
if (hamburger && navLinks) {
  hamburger.addEventListener("click", () => navLinks.classList.toggle("open"));
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.style.opacity = "1";
      e.target.style.transform = "translateY(0)";
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll(".step-card,.stage-card,.feature-card").forEach((el) => {
  el.style.opacity = "0";
  el.style.transform = "translateY(24px)";
  el.style.transition = "opacity 0.5s ease, transform 0.5s ease";
  observer.observe(el);
});

// Boot: check backend health & update live stats
refreshStats();
