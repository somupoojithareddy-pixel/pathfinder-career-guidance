// ============================================================
// MULTI-STEP QUIZ LOGIC
// ============================================================
let currentStage = null, currentStep = 0, formSteps = [], userData = {};

function resetQuiz() {
  currentStage = null;
  currentStep = 0;
  formSteps = [];
  userData = {};
  document.getElementById("stageSelector").style.display = "block";
  document.getElementById("formContainer").style.display = "none";
}

function buildDynamicStep() {
  const sel = (userData.interest_all && userData.interest_all.length ? userData.interest_all : ["tech"]).slice(0, 3);
  const fields = [];
  sel.forEach((k) => {
    (QB[k] || []).forEach((x, i) => {
      fields.push({
        type: "radio",
        name: `dq_${k}_${i}`,
        label: `${INTEREST_LABEL[k]} · ${x.q}`,
        required: true,
        options: x.o.map((o) => ({ value: o[1], label: o[0] }))
      });
    });
  });
  return {
    id: "dynquiz",
    dynamic: true,
    title: "Your Personalised Quiz",
    subtitle: "Questions picked from your interests: " + sel.map((k) => INTEREST_LABEL[k]).join(", ") + ".",
    fields
  };
}

function getSteps(stage) {
  const base = getStepsBase(stage);
  const i = base.findIndex((x) => x.id === "interests");
  if (i >= 0) base.splice(i + 1, 0, { id: "dynquiz", dynamic: true, title: "", subtitle: "", fields: [] });
  return base;
}

function initForm(stage) {
  currentStage = stage;
  userData = { stage };
  formSteps = getSteps(stage);
  currentStep = 0;
  document.getElementById("stageSelector").style.display = "none";
  document.getElementById("formContainer").style.display = "block";
  renderStep();
}

function renderStep() {
  if (formSteps[currentStep].dynamic) formSteps[currentStep] = buildDynamicStep();
  const step = formSteps[currentStep];
  const total = formSteps.length;
  const pct = Math.round((currentStep / total) * 100);
  document.getElementById("progressFill").style.width = `${pct}%`;
  document.getElementById("progressLabel").textContent = `Step ${currentStep + 1} of ${total}`;
  document.getElementById("prevBtn").style.display = currentStep > 0 ? "inline-flex" : "none";
  document.getElementById("nextBtn").textContent = currentStep === total - 1 ? "🎯 Get My Suggestions →" : "Next →";

  const container = document.getElementById("formSteps");
  container.innerHTML = "";
  const el = document.createElement("div");
  el.className = "form-step active";
  el.innerHTML = `<div class="step-title">${escapeHtml(step.title)}</div><div class="step-subtitle">${escapeHtml(step.subtitle)}</div>${renderFields(step.fields)}`;
  container.appendChild(el);
  restoreValues(step.fields);
  attachFieldEvents();
}

function renderFields(fields) {
  return fields.map((f) => {
    switch (f.type) {
      case "text":
        return `<div class="form-group"><label>${escapeHtml(f.label)}${f.required ? " *" : ""}</label><input type="text" name="${escapeHtml(f.name)}" placeholder="${escapeHtml(f.placeholder || "")}" autocomplete="off"/></div>`;
      case "select": {
        const opts = f.options.map((o) =>
          typeof o === "string"
            ? `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`
            : `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`
        ).join("");
        return `<div class="form-group"><label>${escapeHtml(f.label)}${f.required ? " *" : ""}</label><select name="${escapeHtml(f.name)}"><option value="">— Select —</option>${opts}</select></div>`;
      }
      case "slider": {
        const suf = f.name === "cgpa" ? "" : f.name.toLowerCase().includes("rank") ? "" : "%";
        return `<div class="form-group"><label>${escapeHtml(f.label)}: <span class="slider-value" id="sv_${escapeHtml(f.name)}">${f.default}${suf}</span></label><input type="range" class="slider-input" name="${escapeHtml(f.name)}" min="${f.min}" max="${f.max}" value="${f.default}" step="${f.step || 1}"/></div>`;
      }
      case "radio": {
        const ropts = f.options.map((o) =>
          `<label class="check-item"><input type="radio" name="${escapeHtml(f.name)}" value="${escapeHtml(o.value)}"/>${escapeHtml(o.label)}</label>`
        ).join("");
        return `<div class="form-group"><label>${escapeHtml(f.label)}${f.required ? " *" : ""}</label><div class="checkbox-grid">${ropts}</div></div>`;
      }
      case "checkbox": {
        const copts = f.options.map((o) =>
          `<label class="check-item"><input type="checkbox" name="${escapeHtml(f.name)}" value="${escapeHtml(o.value)}"/>${escapeHtml(o.label)}</label>`
        ).join("");
        return `<div class="form-group"><label>${escapeHtml(f.label)}</label><div class="checkbox-grid">${copts}</div></div>`;
      }
      default:
        return "";
    }
  }).join("");
}

function restoreValues(fields) {
  const c = document.getElementById("formSteps");
  fields.forEach((f) => {
    const val = f.type === "checkbox" ? userData[`${f.name}_all`] : userData[f.name];
    if (val === undefined || val === null || val === "") return;
    if (f.type === "text" || f.type === "select") {
      const el = c.querySelector(`[name="${f.name}"]`);
      if (el) el.value = val;
    }
    if (f.type === "slider") {
      const el = c.querySelector(`[name="${f.name}"]`);
      if (el) {
        el.value = val;
        const sv = document.getElementById(`sv_${f.name}`);
        if (sv) sv.textContent = val + (f.name === "cgpa" ? "" : f.name.toLowerCase().includes("rank") ? "" : "%");
      }
    }
    if (f.type === "radio") {
      c.querySelectorAll(`[name="${f.name}"]`).forEach((r) => {
        if (r.value === val) {
          r.checked = true;
          r.closest(".check-item").classList.add("selected");
        }
      });
    }
    if (f.type === "checkbox" && Array.isArray(val)) {
      c.querySelectorAll(`[name="${f.name}"]`).forEach((cb) => {
        if (val.includes(cb.value)) {
          cb.checked = true;
          cb.closest(".check-item").classList.add("selected");
        }
      });
    }
  });
}

function attachFieldEvents() {
  const c = document.getElementById("formSteps");
  c.querySelectorAll(".slider-input").forEach((s) => {
    s.addEventListener("input", () => {
      const sv = document.getElementById(`sv_${s.name}`);
      if (sv) {
        const suf = s.name === "cgpa" ? "" : s.name.toLowerCase().includes("rank") ? "" : "%";
        sv.textContent = s.value + suf;
      }
    });
  });
  c.querySelectorAll('input[type="radio"]').forEach((r) => {
    r.addEventListener("change", () => {
      c.querySelectorAll(`input[type="radio"][name="${r.name}"]`).forEach((x) =>
        x.closest(".check-item").classList.remove("selected")
      );
      r.closest(".check-item").classList.add("selected");
    });
  });
  c.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener("change", () => {
      if (cb.name === "interest" && cb.checked && c.querySelectorAll('input[name="interest"]:checked').length > 3) {
        cb.checked = false;
        showNotif("You can select up to 3 interests.", "error");
        return;
      }
      cb.closest(".check-item").classList[cb.checked ? "add" : "remove"]("selected");
    });
  });
}

function collectStepData() {
  const step = formSteps[currentStep];
  let valid = true;
  const c = document.getElementById("formSteps");
  step.fields.forEach((f) => {
    if (f.type === "checkbox") {
      const checked = [...c.querySelectorAll(`[name="${f.name}"]:checked`)].map((x) => x.value);
      if (f.name === "interest" && checked.length === 0) valid = false;
      if (checked.length > 0) userData[f.name] = checked[0];
      userData[`${f.name}_all`] = checked;
    } else if (f.type === "radio") {
      const sel = c.querySelector(`[name="${f.name}"]:checked`);
      if (f.required && !sel) { valid = false; return; }
      if (sel) userData[f.name] = sel.value;
    } else if (f.type === "slider") {
      const el = c.querySelector(`[name="${f.name}"]`);
      if (el) userData[f.name] = parseFloat(el.value);
    } else {
      const el = c.querySelector(`[name="${f.name}"]`);
      if (f.required && el && !el.value.trim()) {
        valid = false;
        el.style.borderColor = "var(--red)";
        return;
      }
      if (el) {
        el.style.borderColor = "";
        userData[f.name] = el.value.trim();
      }
    }
  });
  if (step.dynamic) {
    userData.quizTags = step.fields.flatMap((f) => (userData[f.name] || "").split(",")).filter(Boolean);
  }
  return valid;
}

function showNotif(msg, type = "info") {
  const el = document.createElement("div");
  el.style.cssText = `position:fixed;top:80px;right:24px;padding:14px 22px;border-radius:12px;font-weight:600;font-size:0.88rem;z-index:9999;background:${type === "error" ? "#ef4444" : "#10b981"};color:#fff;box-shadow:0 4px 20px rgba(0,0,0,0.3);`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

document.getElementById("prevBtn").addEventListener("click", () => {
  if (currentStep > 0) {
    currentStep--;
    renderStep();
  }
});

document.getElementById("nextBtn").addEventListener("click", async () => {
  if (!collectStepData()) {
    showNotif("Please fill in all required fields.", "error");
    return;
  }
  if (currentStep < formSteps.length - 1) {
    currentStep++;
    renderStep();
    return;
  }

  const nextBtn = document.getElementById("nextBtn");
  nextBtn.textContent = "⏳ Analysing…";
  nextBtn.disabled = true;

  try {
    const response = await API.suggest(userData);
    window.latestReport = response;
    localStorage.setItem("pathfinder_user", JSON.stringify(userData));
    localStorage.setItem("pathfinder_last_report_id", response.reportId || response.id || "");
    showNotif(response.offline ? "Report generated (static mode)." : "Report generated & saved to SQL!");
    showPage("results");
    if (typeof refreshStats === "function") refreshStats();
  } catch (err) {
    console.error(err);
    showNotif("Could not generate report. Please try again.", "error");
  } finally {
    nextBtn.disabled = false;
    nextBtn.textContent = "🎯 Get My Suggestions →";
  }
});
