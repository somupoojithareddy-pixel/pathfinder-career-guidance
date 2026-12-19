// ============================================================
// RESULTS RENDERING
// ============================================================
async function initResults() {
  const body = document.getElementById("resultsBody");
  const spinner = document.getElementById("loadingSpinner");
  const idLabel = document.getElementById("reportIdLabel");

  spinner.style.display = "block";
  body.innerHTML = "";

  let report = window.latestReport;
  if (!report) {
    const lastId = localStorage.getItem("pathfinder_last_report_id");
    if (lastId) {
      try {
        report = await API.getReport(lastId);
      } catch {
        report = null;
      }
    }
  }

  if (!report || !report.results || !report.profile) {
    const saved = JSON.parse(localStorage.getItem("pathfinder_user") || "{}");
    if (saved.stage) {
      try {
        report = await API.suggest(saved);
        window.latestReport = report;
      } catch {
        report = null;
      }
    }
  }

  spinner.style.display = "none";

  if (!report || !report.results) {
    idLabel.textContent = "";
    body.innerHTML = `<div class="empty-state"><h2>No Report Found</h2><p style="color:var(--text2);margin:16px 0 24px">Please fill the career quiz first to generate personalised suggestions.</p><button class="btn-primary" onclick="showPage('quiz')">Take the Quiz →</button></div>`;
    return;
  }

  const ud = report.profile;
  const rid = report.reportId || report.id || "";
  idLabel.textContent = rid ? `Report ID: ${rid}${report.offline ? " (local)" : " • Saved in SQL"}` : "";
  document.getElementById("resultsTitle").textContent = ud.name ? `${ud.name}'s Career Report` : "Your Career Suggestions";
  const stageName = { "10th": "After 10th", "12th": "After 12th", btech_during: "B.Tech student", btech_after: "B.Tech graduate" }[ud.stage] || "";
  document.getElementById("resultsSubtitle").textContent = `Based on your ${stageName} profile — personalised career recommendations.`;

  renderResults(report.results, ud);
}

function renderResults(results, ud) {
  const body = document.getElementById("resultsBody");
  body.innerHTML = "";
  const sections = [];

  sections.push(makeProfileSummary(ud));
  if (results.analysis && results.analysis.length) sections.push(makeAnalysis(results.analysis));
  if (results.primary && results.primary.length) sections.push(makeCareers("🎯 Top Career Suggestions", results.primary, true));
  if (results.alternates && results.alternates.length) sections.push(makeCareers("🔀 Alternative Career Paths", results.alternates, false));
  if (results.roadmap && results.primary && results.primary[0]) sections.push(makeRoadmap(results.primary[0], results.roadmap));
  if (results.state) {
    sections.push(makeStateGuide(results.state, results.stateInfo, ud));
    if (results.stateColleges && results.stateColleges.length) sections.push(makeColleges(results.stateColleges, `🏫 Top Colleges in ${results.state}`));
    else sections.push(makeNote(`🏫 Colleges in ${results.state}`, `No colleges in ${results.state} matched your stream and budget in our list. Try a higher budget or check the nationwide list below.`));
  }
  if (results.colleges && results.colleges.length) {
    sections.push(makeColleges(results.colleges, results.state ? "🇮🇳 Other Top Colleges Across India" : "🏫 Recommended Colleges"));
  }
  if (results.courses && results.courses.length) sections.push(makeCourses(results.courses));
  sections.push(makeCTA());

  sections.forEach((s, i) => {
    s.style.opacity = "0";
    s.style.transform = "translateY(20px)";
    body.appendChild(s);
    setTimeout(() => {
      s.style.transition = "all 0.5s ease";
      s.style.opacity = "1";
      s.style.transform = "translateY(0)";
    }, i * 100);
  });
}

function makeProfileSummary(d) {
  const items = [
    { label: "Stage", value: STAGE_LABELS[d.stage] || d.stage },
    { label: "Stream", value: d.streamLabel || d.stream || "N/A" },
    { label: "Marks/CGPA", value: d.cgpa ? `${d.cgpa} CGPA` : (d.marks12 ? `${d.marks12}%` : `${d.marks10 || "N/A"}%`) },
    { label: "Interests", value: (d.interest_all || []).map((k) => INTEREST_LABEL[k] || k).join(", ") || "N/A" },
    { label: "Budget", value: BUDGET_LABELS[d.budget] || "N/A" },
    { label: "Location", value: d.location || "Pan-India" },
    { label: "Hardwork", value: d.hardwork ? (d.hardwork.charAt(0).toUpperCase() + d.hardwork.slice(1)) : "N/A" },
    { label: "Dream Goal", value: d.dreamGoal || "—" }
  ];
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">📋 Your Profile Summary</div><div class="profile-summary">${items.map((i) => `<div class="profile-item"><label>${escapeHtml(i.label)}</label><span>${escapeHtml(i.value)}</span></div>`).join("")}</div>`;
  return div;
}

function makeAnalysis(msgs) {
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">🔍 Profile Analysis</div><div style="display:flex;flex-direction:column;gap:12px;margin-top:16px">${msgs.map((m) => `<div style="padding:14px 18px;background:var(--surface);border:1px solid var(--border);border-radius:12px;font-size:0.92rem;color:var(--text2)">${escapeHtml(m)}</div>`).join("")}</div>`;
  return div;
}

function makeCareers(title, careers, isPrimary) {
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">${escapeHtml(title)}</div><div class="career-cards">${careers.map((c, i) => `
    <div class="career-card ${isPrimary && i === 0 ? "primary" : ""}">
      <div class="career-card-icon">${escapeHtml(c.icon)}</div>
      <h3>${escapeHtml(c.name)}</h3>
      <p>${escapeHtml(c.description)}</p>
      <div class="career-card-meta">
        <span class="meta-tag green">💰 ${escapeHtml(c.salary)}</span>
        <span class="meta-tag amber">📈 ${escapeHtml(c.growth)}</span>
        <span class="meta-tag">${escapeHtml(c.duration)}</span>
        <span class="meta-tag blue">🏢 ${escapeHtml(c.field)}</span>
      </div>
      ${c.skills ? `<div style="margin-top:12px;font-size:0.8rem;color:var(--text3)">Skills: ${escapeHtml(c.skills.join(" · "))}</div>` : ""}
      ${typeof c.matchScore === "number" ? `<div style="margin-top:10px;display:flex;align-items:center;gap:8px"><div style="flex:1;height:4px;border-radius:2px;background:var(--bg3);overflow:hidden"><div style="width:${c.matchScore}%;height:100%;background:var(--amber);border-radius:2px"></div></div><span style="font-size:0.75rem;color:var(--amber);font-weight:700">${c.matchScore}% match</span></div>` : ""}
    </div>`).join("")}</div>`;
  return div;
}

function makeRoadmap(career, steps) {
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">🗺️ Roadmap for ${escapeHtml(career.name)}</div><div class="roadmap">${steps.map((s) => `<div class="roadmap-step"><div class="roadmap-dot">${escapeHtml(s.icon)}</div><div class="roadmap-content"><h4>${escapeHtml(s.title)}</h4><p>${escapeHtml(s.desc)}</p></div></div>`).join("")}</div>`;
  return div;
}

function makeColleges(colleges, title) {
  const div = document.createElement("div");
  div.className = "results-section";
  const types = [...new Set(colleges.map((c) => c.type))].slice(0, 6);
  div.innerHTML = `
    <div class="results-section-title">${escapeHtml(title)}</div>
    <div class="college-filters">
      <input type="text" class="search-box" placeholder="🔍 Search colleges, cities, exams…"/>
      <button class="filter-btn active" data-filter="all">All</button>
      ${types.map((t) => `<button class="filter-btn" data-filter="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
    </div>
    <div class="college-table-wrap">
      <table>
        <thead><tr><th>College</th><th>Location</th><th>Type</th><th>Entrance</th><th>Budget</th><th>Rating</th><th>Courses</th></tr></thead>
        <tbody>
          ${colleges.map((c) => `
            <tr data-type="${escapeHtml(c.type)}" data-search="${escapeHtml(`${c.name} ${c.location} ${c.state} ${c.jeeType || ""}`.toLowerCase())}">
              <td class="college-name">${escapeHtml(c.name)}</td>
              <td>${escapeHtml(c.location)}, ${escapeHtml(c.state)}</td>
              <td>${escapeHtml(c.type)}</td>
              <td style="font-size:0.78rem">${escapeHtml(c.jeeType || "—")}</td>
              <td><span class="budget-badge ${c.budgetNum <= 2 ? "budget-low" : c.budgetNum === 3 ? "budget-mid" : "budget-high"}">${escapeHtml(c.budget)}</span></td>
              <td>${"★".repeat(c.rating || 3)}${"☆".repeat(5 - (c.rating || 3))}</td>
              <td style="font-size:0.78rem;color:var(--text3)">${escapeHtml((c.courses || []).slice(0, 3).join(", "))}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;

  const search = div.querySelector(".search-box");
  const btns = div.querySelectorAll(".filter-btn");
  function applyFilter() {
    const q = search.value.toLowerCase();
    const af = div.querySelector(".filter-btn.active").dataset.filter;
    div.querySelectorAll("tbody tr").forEach((r) => {
      r.style.display = r.dataset.search.includes(q) && (af === "all" || r.dataset.type === af) ? "" : "none";
    });
  }
  search.addEventListener("input", applyFilter);
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    applyFilter();
  }));
  return div;
}

function makeNote(title, msg) {
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">${escapeHtml(title)}</div><div style="margin-top:16px;padding:14px 18px;background:var(--surface);border:1px solid var(--border);border-radius:12px;font-size:0.92rem;color:var(--text2)">${escapeHtml(msg)}</div>`;
  return div;
}

function makeStateGuide(state, info, ud) {
  if (!info) return makeNote(`📍 ${state} Guidance`, `Colleges in ${state} are listed below.`);
  const SM = { MEC: "Commerce", CEC: "Commerce", HEC: "Arts", CSE: "MPC", ECE: "MPC", EEE: "MPC", Mechanical: "MPC", Civil: "MPC", Chemical: "MPC", IT: "MPC", Aerospace: "MPC", Other: "MPC", Biotechnology: "BiPC" };
  const stream = SM[ud.stream] || ud.stream;
  const rows = [];
  if (stream === "MPC" || !stream) rows.push(["🎓 Engineering route", info.eng]);
  if (stream === "BiPC" || !stream) rows.push(["🏥 Medical route", info.med]);
  rows.push(["📝 Other entrances", info.other]);
  rows.push(["🏛️ State govt jobs", info.gov]);
  rows.push(["💰 Scholarships & aid", info.aid]);
  rows.push(["🏙️ Career hubs", info.hubs]);
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">📍 ${escapeHtml(state)} – Exams, Aid &amp; Opportunities</div><div class="profile-summary" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${rows.map((r) => `<div class="profile-item"><label>${escapeHtml(r[0])}</label><span style="font-size:0.88rem;font-weight:500">${escapeHtml(r[1])}</span></div>`).join("")}</div><p style="font-size:0.78rem;color:var(--text3)">Exam names and counselling processes change every year — always confirm on the official state / NTA websites.</p>`;
  return div;
}

function makeCourses(courses) {
  const div = document.createElement("div");
  div.className = "results-section";
  div.innerHTML = `<div class="results-section-title">📚 Recommended Courses &amp; Certifications</div><div class="course-cards">${courses.map((c) => `<div class="course-card"><div class="course-platform">${escapeHtml(c.platform)}</div><h4>${escapeHtml(c.title)}</h4><p>${escapeHtml(c.description)}</p><div class="course-meta"><span class="course-level">${escapeHtml(c.level)}</span><span class="course-level">⏱ ${escapeHtml(c.duration)}</span></div></div>`).join("")}</div>`;
  return div;
}

function makeCTA() {
  const div = document.createElement("div");
  div.className = "results-section";
  div.style.textAlign = "center";
  div.innerHTML = `<div style="background:var(--surface);border:1px solid var(--border);border-radius:24px;padding:48px;max-width:620px;margin:0 auto"><div style="font-size:2.5rem;margin-bottom:16px">🚀</div><h3 style="font-family:var(--font-head);font-size:1.5rem;font-weight:800;margin-bottom:12px">Your Path Starts Today!</h3><p style="color:var(--text2);font-size:0.92rem;margin-bottom:24px">Download your complete career report, check saved reports, or retake the quiz with different preferences.</p><div style="display:flex;gap:16px;justify-content:center;flex-wrap:wrap"><button class="btn-primary" onclick="window.print()">⬇ Download / Print Report</button><button class="btn-ghost" onclick="showPage('quiz')">↺ Retake Quiz</button></div><p style="margin-top:24px;font-size:0.8rem;color:var(--text3)">💬 Have questions? Ask PathBot using the chat icon →</p></div>`;
  return div;
}
