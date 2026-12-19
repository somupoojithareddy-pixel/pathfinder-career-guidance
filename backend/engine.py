"""Rule-based career recommendation engine powered by SQLite data."""

import re

from db import (
    fetch_all_careers,
    fetch_all_courses,
    fetch_colleges,
    fetch_roadmap,
    fetch_state_info,
    get_hardwork_level,
)

STREAM_MAP = {
    "CSE": "MPC",
    "ECE": "MPC",
    "EEE": "MPC",
    "Mechanical": "MPC",
    "Civil": "MPC",
    "Chemical": "MPC",
    "IT": "MPC",
    "Biotechnology": "BiPC",
    "Aerospace": "MPC",
    "Other": "MPC",
    "MEC": "Commerce",
    "CEC": "Commerce",
    "HEC": "Arts",
}

BUDGET_MAP = {"very_low": 1, "low": 2, "moderate": 3, "high": 4, "very_high": 5}
HARDWORK_MAP = {"low": 1, "medium": 2, "high": 3}
MEDICAL_TYPES = {"AIIMS", "JIPMER", "Government Medical", "Private Medical"}
POST_GRAD_ONLY = {"ms_abroad", "gate_mtech", "mba_finance", "investment_banking"}


def _to_float(val, default: float = 0.0) -> float:
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def score_career(career: dict, user: dict) -> int:
    score = 0
    stage = user.get("stage", "")
    cid = career["id"]

    if stage in ("10th", "12th") and cid in POST_GRAD_ONLY:
        return 0

    user_stream = user.get("stream")
    c_streams = career.get("stream", [])
    if not user_stream or user_stream in c_streams or "general" in c_streams:
        score += 30
    else:
        return 0

    if stage in ("btech_during", "btech_after"):
        marks = _to_float(user.get("cgpa"), 6.5) * 10
    else:
        marks = _to_float(user.get("marks12") or user.get("marks10"), 60)

    req_marks = career.get("minMarks12") or career.get("minMarks10") or 50
    if marks >= req_marks + 10:
        score += 20
    elif marks >= req_marks:
        score += 15
    elif marks >= req_marks - 10:
        score += 8
    else:
        score += 2

    ci = career.get("interest", [])
    ints = user.get("interest_all") or ([user["interest"]] if user.get("interest") else [])
    ints = [i for i in ints if i]

    hobby_words = [w for w in re.split(r"[^a-z]+", (user.get("hobby") or "").lower()) if len(w) > 2]
    interest_matches = sum(1 for i in ints if i in ci) + sum(0.5 for w in hobby_words if w in ci)
    score += min(interest_matches * 8, 24)

    quiz_tags = user.get("quizTags") or []
    tag_hits = sum(1 for t in quiz_tags if t in ci)
    score += min(tag_hits * 3, 21)

    entrance_exam = (user.get("entranceExam") or "").strip().lower()
    if entrance_exam and entrance_exam not in ("none", "none yet") and career.get("entrances"):
        if any(entrance_exam in e.lower() or e.lower() in entrance_exam for e in career["entrances"]):
            score += 10

    user_budget = BUDGET_MAP.get(user.get("budget"), 3)
    hw_req = career.get("hardworkLevel") or get_hardwork_level(cid)
    if user_budget >= hw_req:
        score += 8
    elif user_budget >= hw_req - 1:
        score += 4

    user_hw = HARDWORK_MAP.get(user.get("hardwork"), 2)
    if user_hw >= hw_req:
        score += 7
    elif user_hw == hw_req - 1:
        score += 3

    dream = (user.get("dreamGoal") or "").strip().lower()
    if dream:
        cname = career["name"].lower()
        first_word = dream.split()[0]
        if dream in cname or (len(first_word) > 2 and first_word in cname):
            score += 5

    if stage == "btech_after" and user.get("preference") == "higher_studies":
        if any(k in cid for k in ("gate", "ms", "mba")):
            score += 10

    return min(round(score / 115 * 100), 98)


def filter_colleges(colleges: list[dict], user: dict) -> list[dict]:
    user_budget = BUDGET_MAP.get(user.get("budget"), 3)
    user_state = user.get("location") or ""
    user_stream = user.get("stream")
    user_stage = user.get("stage", "")

    scored = []
    for c in colleges:
        c_streams = c.get("streams", [])
        if c_streams and user_stream not in c_streams and "all" not in c_streams:
            continue
        if c["budgetNum"] > user_budget + 1:
            continue
        if c["type"] in MEDICAL_TYPES and user_stream != "BiPC":
            continue
        if c["type"] == "IIM" and user_stage not in ("btech_after", "btech_during"):
            continue

        score = 0
        if c["budgetNum"] <= user_budget:
            score += 30
        elif c["budgetNum"] <= user_budget + 1:
            score += 10
        if user_stream in c_streams:
            score += 25
        if user_state and c["state"] == user_state:
            score += 20
        score += (c.get("rating") or 3) * 5

        entry = dict(c)
        entry["score"] = score
        scored.append(entry)

    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored


def filter_courses(courses: list[dict], career_ids: list[str]) -> list[dict]:
    relevant = []
    seen = set()

    for cid in career_ids:
        for c in courses:
            if c["title"] in seen:
                continue
            cats = c.get("category", [])
            if cid in cats or "all" in cats:
                seen.add(c["title"])
                relevant.append(c)

    if len(relevant) < 5:
        for c in courses:
            if c["title"] not in seen:
                seen.add(c["title"])
                relevant.append(c)
                if len(relevant) >= 8:
                    break

    return relevant[:10]


def analyze_profile(user: dict) -> list[str]:
    msgs = []
    stage = user.get("stage", "")
    if stage in ("btech_during", "btech_after") and user.get("cgpa"):
        cgpa = _to_float(user.get("cgpa"), 0)
        if cgpa >= 8.5:
            msgs.append(f"🌟 Strong academic standing ({cgpa} CGPA)! You are competitive for top product roles, GATE, and MS programs.")
        elif cgpa >= 7.0:
            msgs.append(f"✅ Good CGPA ({cgpa}). Pair it with strong projects, internships, and DSA/domain skills.")
        else:
            msgs.append(f"💡 CGPA ({cgpa}) is just one metric — focus on standout projects, certifications, and practical skills.")
    else:
        marks = _to_float(user.get("marks12") or user.get("marks10"), 0)
        if marks >= 90:
            msgs.append("🌟 Excellent academic score! You qualify for the top-tier colleges in India.")
        elif marks >= 75:
            msgs.append("✅ Good academic score. You have solid college options available.")
        elif marks >= 60:
            msgs.append("👍 Decent marks. Focus on entrance exams and skill development.")
        else:
            msgs.append("💡 Your marks leave room for improvement. Consider vocational paths or entrance exam retakes.")

    hw = user.get("hardwork")
    if hw == "high":
        msgs.append("🔥 High hardwork level — you're suited for competitive goals like GATE, UPSC, or NEET.")
    elif hw == "medium":
        msgs.append("⚡ Medium effort expected — pick careers with balanced preparation demands.")
    else:
        msgs.append("🌱 Low hardwork preference noted — suggesting careers with manageable study load.")

    budget = user.get("budget")
    if budget in ("very_low", "low"):
        msgs.append("💰 Budget is tight — we've prioritised government/subsidised colleges and free online courses.")
    elif budget in ("high", "very_high"):
        msgs.append("💳 Good budget availability — premium private colleges and international options are possible.")

    return msgs


def suggest(raw: dict) -> dict:
    user_profile = dict(raw)
    raw_stream = raw.get("stream")
    if raw_stream in STREAM_MAP:
        user_profile["stream"] = STREAM_MAP[raw_stream]

    all_careers = fetch_all_careers()
    scored = []
    for c in all_careers:
        match_score = score_career(c, user_profile)
        if match_score > 0:
            item = dict(c)
            item["matchScore"] = match_score
            scored.append(item)
    scored.sort(key=lambda x: x["matchScore"], reverse=True)

    primary = scored[:3]
    alternates = scored[3:8]

    college_user = dict(user_profile)
    if not college_user.get("stream"):
        if primary and primary[0]["stream"] and primary[0]["stream"][0] != "general":
            college_user["stream"] = primary[0]["stream"][0]
        else:
            college_user["stream"] = "MPC"

    all_colleges = fetch_colleges()
    filtered_colleges = filter_colleges(all_colleges, college_user)

    state = user_profile.get("location") or ""
    has_state = bool(state) and state not in ("Any (Pan-India)", "Abroad")
    state_colleges = [c for c in filtered_colleges if c["state"] == state][:15] if has_state else []
    other_colleges = ([c for c in filtered_colleges if c["state"] != state] if has_state else filtered_colleges)[:12]

    state_guide = fetch_state_info(state) if has_state else None
    courses = filter_courses(fetch_all_courses(), [c["id"] for c in primary])
    roadmap = fetch_roadmap(primary[0]["id"]) if primary else fetch_roadmap("default")

    analysis = analyze_profile(user_profile)
    if has_state:
        analysis.append(f"📍 You selected {state} — colleges and exam guidance for {state} are shown first.")
    tags = user_profile.get("quizTags") or []
    if tags:
        unique_tags = list(dict.fromkeys(tags))[:6]
        analysis.append(f"🧠 Your personalised quiz answers (tags: {', '.join(unique_tags)}) were used to rank careers.")

    return {
        "primary": primary,
        "alternates": alternates,
        "colleges": other_colleges,
        "stateColleges": state_colleges,
        "state": state if has_state else None,
        "stateInfo": state_guide or None,
        "courses": courses,
        "roadmap": roadmap,
        "analysis": analysis,
    }
