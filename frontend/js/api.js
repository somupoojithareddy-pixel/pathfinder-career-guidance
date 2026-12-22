// ============================================================
// API CLIENT (Flask + SQLite Backend with Static Fallback)
// ============================================================
const API = (function () {
  const BASE = (window.PATHFINDER_CONFIG?.API_BASE_URL || "").replace(/\/$/, "");
  let backendOnline = null;
  let fallbackCache = null;

  function url(path) {
    return `${BASE}${path}`;
  }

  async function request(path, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(url(path), {
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
        signal: controller.signal,
        ...options
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `HTTP ${res.status}`);
      }
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Non-JSON response (static mode)");
      }
      const data = await res.json();
      backendOnline = true;
      updateStatusPill(true);
      return data;
    } catch (err) {
      backendOnline = false;
      updateStatusPill(false);
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function updateStatusPill(online) {
    const pill = document.getElementById("apiStatusPill");
    const txt = document.getElementById("apiStatusText");
    if (!pill || !txt) return;
    pill.classList.remove("online", "offline");
    pill.classList.add(online ? "online" : "offline");
    txt.textContent = online
      ? "Connected to Flask + SQL Backend"
      : "Static Mode (Backend Offline)";
  }

  async function loadFallbackData() {
    if (fallbackCache) return fallbackCache;
    const res = await fetch("data/fallback_data.json");
    fallbackCache = await res.json();
    return fallbackCache;
  }

  // Fallback client-side scorer (used only if backend server is unreachable)
  function localSuggest(raw, data) {
    const STREAM_MAP = {
      CSE: "MPC", ECE: "MPC", EEE: "MPC", Mechanical: "MPC", Civil: "MPC",
      Chemical: "MPC", IT: "MPC", Biotechnology: "BiPC", Aerospace: "MPC",
      Other: "MPC", MEC: "Commerce", CEC: "Commerce", HEC: "Arts"
    };
    const HIGH = ["mbbs", "ca", "ias", "vlsi", "ai_ml", "research", "law", "gate_mtech", "ms_abroad"];
    const MED = ["cse", "data_science", "ece", "mech", "mba_finance", "investment_banking", "biotech", "cs"];
    const hwReq = (c) => (HIGH.includes(c.id) ? 3 : MED.includes(c.id) ? 2 : 1);
    const budgetMap = { very_low: 1, low: 2, moderate: 3, high: 4, very_high: 5 };
    const hwMap = { low: 1, medium: 2, high: 3 };

    const u = { ...raw };
    if (STREAM_MAP[raw.stream]) u.stream = STREAM_MAP[raw.stream];

    const scoreCareer = (career) => {
      if ((u.stage === "10th" || u.stage === "12th") && ["ms_abroad", "gate_mtech", "mba_finance", "investment_banking"].includes(career.id)) return 0;
      let score = 0;
      if (!u.stream || career.stream.includes(u.stream) || career.stream.includes("general")) score += 30;
      else return 0;
      const marks = u.stage === "btech_during" || u.stage === "btech_after" ? (u.cgpa * 10) : (u.marks12 || u.marks10 || 60);
      const req = career.minMarks12 || career.minMarks10 || 50;
      if (marks >= req + 10) score += 20;
      else if (marks >= req) score += 15;
      else if (marks >= req - 10) score += 8;
      else score += 2;
      const ci = career.interest || [];
      const ints = (u.interest_all && u.interest_all.length ? u.interest_all : [u.interest]).filter(Boolean);
      const hwWords = (u.hobby || "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
      const matches = ints.filter((i) => ci.includes(i)).length + hwWords.filter((w) => ci.includes(w)).length * 0.5;
      score += Math.min(matches * 8, 24);
      const tagHits = (u.quizTags || []).filter((t) => ci.includes(t)).length;
      score += Math.min(tagHits * 3, 21);
      if (u.entranceExam && career.entrances && !["none", "none yet"].includes(u.entranceExam.toLowerCase())) {
        if (career.entrances.some((e) => u.entranceExam.toLowerCase().includes(e.toLowerCase()) || e.toLowerCase().includes(u.entranceExam.toLowerCase()))) score += 10;
      }
      const ub = budgetMap[u.budget] || 3;
      const r = hwReq(career);
      if (ub >= r) score += 8; else if (ub >= r - 1) score += 4;
      const uh = hwMap[u.hardwork] || 2;
      if (uh >= r) score += 7; else if (uh === r - 1) score += 3;
      if (u.dreamGoal) {
        const g = u.dreamGoal.toLowerCase();
        const cn = career.name.toLowerCase();
        if (g.includes(cn) || (g.split(" ")[0].length > 2 && cn.includes(g.split(" ")[0]))) score += 5;
      }
      if (u.stage === "btech_after" && u.preference === "higher_studies" && /gate|ms|mba/.test(career.id)) score += 10;
      return Math.min(Math.round((score / 115) * 100), 98);
    };

    const scored = data.careers.map((c) => ({ ...c, matchScore: scoreCareer(c) })).filter((c) => c.matchScore > 0).sort((a, b) => b.matchScore - a.matchScore);
    const primary = scored.slice(0, 3);
    const alternates = scored.slice(3, 8);
    const cu = { ...u, stream: u.stream || (primary[0] && primary[0].stream[0] !== "general" ? primary[0].stream[0] : "MPC") };
    const ub = budgetMap[cu.budget] || 3;
    const cols = data.colleges
      .filter((c) => {
        if (c.streams && !c.streams.includes(cu.stream) && !c.streams.includes("all")) return false;
        if (c.budgetNum > ub + 1) return false;
        if (["AIIMS", "JIPMER", "Government Medical", "Private Medical"].includes(c.type) && cu.stream !== "BiPC") return false;
        if (c.type === "IIM" && !["btech_after", "btech_during"].includes(cu.stage)) return false;
        return true;
      })
      .map((c) => ({
        ...c,
        score: (c.budgetNum <= ub ? 30 : 10) + (c.streams.includes(cu.stream) ? 25 : 0) + (cu.location && c.state === cu.location ? 20 : 0) + (c.rating || 3) * 5
      }))
      .sort((a, b) => b.score - a.score);

    const st = u.location || "";
    const hasState = !!st && st !== "Any (Pan-India)" && st !== "Abroad";
    const stateColleges = hasState ? cols.filter((c) => c.state === st).slice(0, 15) : [];
    const colleges = (hasState ? cols.filter((c) => c.state !== st) : cols).slice(0, 12);
    const seen = new Set();
    const courses = [];
    for (const cid of primary.map((p) => p.id)) {
      for (const c of data.courses) {
        if (!seen.has(c.title) && (c.category.includes(cid) || c.category.includes("all"))) {
          seen.add(c.title);
          courses.push(c);
        }
      }
    }
    if (courses.length < 5) {
      for (const c of data.courses) {
        if (!seen.has(c.title)) {
          seen.add(c.title);
          courses.push(c);
          if (courses.length >= 8) break;
        }
      }
    }
    const roadmap = (primary[0] && data.roadmaps[primary[0].id]) || data.roadmaps.default || [];
    const analysis = [];
    const marks = u.marks12 || u.marks10 || 0;
    if (u.cgpa) analysis.push(`✅ CGPA recorded (${u.cgpa}). Pair it with projects and internships.`);
    else if (marks >= 90) analysis.push("🌟 Excellent academic score! You qualify for the top-tier colleges in India.");
    else if (marks >= 75) analysis.push("✅ Good academic score. You have solid college options available.");
    else if (marks >= 60) analysis.push("👍 Decent marks. Focus on entrance exams and skill development.");
    else analysis.push("💡 Your marks leave room for improvement. Consider vocational paths or entrance exam retakes.");
    if (hasState) analysis.push(`📍 You selected ${st} — colleges and exam guidance for ${st} are shown first.`);

    return {
      primary,
      alternates,
      colleges,
      stateColleges,
      state: hasState ? st : null,
      stateInfo: hasState ? data.state_info[st] || null : null,
      courses: courses.slice(0, 10),
      roadmap,
      analysis
    };
  }

  return {
    isOnline: () => backendOnline === true,
    async getHealth() {
      return request("/api/health");
    },
    async getStats() {
      try {
        return await request("/api/stats");
      } catch {
        const d = await loadFallbackData();
        const saved = JSON.parse(localStorage.getItem("pathfinder_local_reports") || "[]");
        return { careers: d.careers.length, colleges: d.colleges.length, courses: d.courses.length, reports: saved.length };
      }
    },
    async suggest(profile) {
      try {
        return await request("/api/suggest", { method: "POST", body: JSON.stringify(profile) });
      } catch {
        const d = await loadFallbackData();
        const results = localSuggest(profile, d);
        const reportId = "local-" + Date.now().toString(36);
        const createdAt = new Date().toISOString();
        const record = { reportId, createdAt, profile, results, offline: true };
        const saved = JSON.parse(localStorage.getItem("pathfinder_local_reports") || "[]");
        saved.unshift({ id: reportId, name: profile.name || "Student", stage: profile.stage, stream: profile.stream || "Not specified", location: profile.location || "Pan-India", topCareer: results.primary[0]?.name || "—", topCareerIcon: results.primary[0]?.icon || "🎯", matchScore: results.primary[0]?.matchScore || 0, createdAt, profile, results });
        localStorage.setItem("pathfinder_local_reports", JSON.stringify(saved.slice(0, 20)));
        return record;
      }
    },
    async getColleges(params = {}) {
      const qs = new URLSearchParams(params).toString();
      try {
        return await request(`/api/colleges${qs ? "?" + qs : ""}`);
      } catch {
        const d = await loadFallbackData();
        let list = d.colleges;
        if (params.state) list = list.filter((c) => c.state === params.state);
        if (params.type && params.type !== "all") list = list.filter((c) => c.type === params.type);
        if (params.stream && params.stream !== "all") list = list.filter((c) => c.streams.includes(params.stream));
        if (params.q) {
          const q = params.q.toLowerCase();
          list = list.filter((c) => c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q) || c.state.toLowerCase().includes(q));
        }
        return { count: list.length, colleges: list };
      }
    },
    async getCareers(params = {}) {
      const qs = new URLSearchParams(params).toString();
      try {
        return await request(`/api/careers${qs ? "?" + qs : ""}`);
      } catch {
        const d = await loadFallbackData();
        let list = d.careers;
        if (params.stream && params.stream !== "all") list = list.filter((c) => c.stream.includes(params.stream) || c.stream.includes("general"));
        if (params.q) {
          const q = params.q.toLowerCase();
          list = list.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.field.toLowerCase().includes(q));
        }
        return { count: list.length, careers: list };
      }
    },
    async getCourses(params = {}) {
      const qs = new URLSearchParams(params).toString();
      try {
        return await request(`/api/courses${qs ? "?" + qs : ""}`);
      } catch {
        const d = await loadFallbackData();
        let list = d.courses;
        if (params.level && params.level !== "all") list = list.filter((c) => c.level.toLowerCase().includes(params.level.toLowerCase()));
        if (params.q) {
          const q = params.q.toLowerCase();
          list = list.filter((c) => c.title.toLowerCase().includes(q) || c.platform.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
        }
        return { count: list.length, courses: list };
      }
    },
    async getReports() {
      try {
        return await request("/api/reports");
      } catch {
        const saved = JSON.parse(localStorage.getItem("pathfinder_local_reports") || "[]");
        return { count: saved.length, reports: saved };
      }
    },
    async getReport(id) {
      try {
        return await request(`/api/reports/${encodeURIComponent(id)}`);
      } catch {
        const saved = JSON.parse(localStorage.getItem("pathfinder_local_reports") || "[]");
        const found = saved.find((r) => r.id === id);
        if (!found) throw new Error("Report not found");
        return found;
      }
    },
    async deleteReport(id) {
      try {
        return await request(`/api/reports/${encodeURIComponent(id)}`, { method: "DELETE" });
      } catch {
        const saved = JSON.parse(localStorage.getItem("pathfinder_local_reports") || "[]").filter((r) => r.id !== id);
        localStorage.setItem("pathfinder_local_reports", JSON.stringify(saved));
        return { deleted: true, id };
      }
    },
    async chat(message, sessionId) {
      try {
        return await request("/api/chat", { method: "POST", body: JSON.stringify({ message, sessionId }) });
      } catch {
        const d = await loadFallbackData();
        const msg = message.toLowerCase().trim();
        let best = null, bestScore = 0;
        for (const e of d.chatbot_kb) {
          let s = 0;
          for (const kw of e.keywords) {
            if (msg.includes(kw.toLowerCase())) { s += e.priority || 5; if (msg === kw.toLowerCase()) s += 5; }
          }
          if (s > bestScore) { bestScore = s; best = e; }
        }
        if (best && bestScore > 0) return { reply: best.response, offline: true };
        for (const c of d.careers) {
          if (msg.includes(c.name.toLowerCase()) || msg.split(" ").includes(c.id.toLowerCase())) {
            return { reply: `**${c.icon} ${c.name}**\n\n${c.description}\n\n**Field:** ${c.field}\n**Duration:** ${c.duration}\n**Salary:** ${c.salary}\n**Growth:** ${c.growth}\n**Skills:** ${(c.skills || []).join(", ")}`, offline: true };
          }
        }
        return { reply: "I'm not sure about that. Ask me about JEE, NEET, GATE, CAT, UPSC, CA, low budget colleges, or take the **PathFinder Quiz**! 🎯", offline: true };
      }
    }
  };
})();
