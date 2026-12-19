"""Flask REST API & Static File Server for PathFinder Career Guidance System."""

import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

import chatbot
import db
import engine

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"

# Initialize SQLite database and seed data if empty
db.init_db()

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")

# Allow Netlify frontend or any configured origin to call /api/*
allowed_origins = os.environ.get("CORS_ORIGINS", "*")
CORS(app, resources={r"/api/*": {"origins": allowed_origins.split(",") if allowed_origins != "*" else "*"}})


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ------------------------------------------------------------
# API ROUTES
# ------------------------------------------------------------
@app.get("/api/health")
def api_health():
    stats = db.get_stats()
    return jsonify({"status": "ok", "database": "sqlite", "stats": stats})


@app.get("/api/stats")
def api_stats():
    return jsonify(db.get_stats())


@app.get("/api/careers")
def api_careers():
    stream = request.args.get("stream", "").strip()
    field = request.args.get("field", "").strip().lower()
    query = request.args.get("q", "").strip().lower()

    careers = db.fetch_all_careers()
    if stream and stream.lower() != "all":
        careers = [c for c in careers if stream in c["stream"] or "general" in c["stream"]]
    if field and field != "all":
        careers = [c for c in careers if field in c["field"].lower()]
    if query:
        careers = [
            c for c in careers
            if query in c["name"].lower()
            or query in c["description"].lower()
            or query in c["field"].lower()
            or any(query in s.lower() for s in c.get("skills", []))
        ]
    return jsonify({"count": len(careers), "careers": careers})


@app.get("/api/colleges")
def api_colleges():
    state = request.args.get("state", "").strip()
    college_type = request.args.get("type", "").strip()
    stream = request.args.get("stream", "").strip()
    query = request.args.get("q", "").strip()
    max_budget_raw = request.args.get("max_budget", "").strip()
    max_budget = int(max_budget_raw) if max_budget_raw.isdigit() else None

    colleges = db.fetch_colleges(
        state=state,
        college_type=college_type,
        stream=stream,
        max_budget=max_budget,
        query=query,
    )
    return jsonify({"count": len(colleges), "colleges": colleges})


@app.get("/api/courses")
def api_courses():
    category = request.args.get("category", "").strip().lower()
    level = request.args.get("level", "").strip().lower()
    query = request.args.get("q", "").strip().lower()

    courses = db.fetch_all_courses()
    if category and category != "all":
        courses = [c for c in courses if category in [x.lower() for x in c["category"]]]
    if level and level != "all":
        courses = [c for c in courses if level in c["level"].lower()]
    if query:
        courses = [
            c for c in courses
            if query in c["title"].lower()
            or query in c["platform"].lower()
            or query in c["description"].lower()
        ]
    return jsonify({"count": len(courses), "courses": courses})


@app.get("/api/states")
def api_states():
    info = db.fetch_state_info()
    return jsonify({"count": len(info), "states": info})


@app.get("/api/states/<state_name>")
def api_state_detail(state_name: str):
    info = db.fetch_state_info(state_name)
    if not info:
        return jsonify({"error": "State not found"}), 404
    return jsonify(info)


@app.post("/api/suggest")
def api_suggest():
    payload = request.get_json(silent=True) or {}
    if not payload.get("stage"):
        return jsonify({"error": "Missing required field: stage"}), 400

    results = engine.suggest(payload)
    report_id = uuid.uuid4().hex[:10]
    created_at = now_iso()

    db.save_submission(report_id, payload, results, created_at)
    return jsonify({
        "reportId": report_id,
        "createdAt": created_at,
        "profile": payload,
        "results": results,
    }), 201


@app.get("/api/reports")
def api_list_reports():
    limit_raw = request.args.get("limit", "20")
    try:
        limit = max(1, min(int(limit_raw), 100))
    except ValueError:
        limit = 20
    reports = db.list_submissions(limit=limit)
    return jsonify({"count": len(reports), "reports": reports})


@app.get("/api/reports/<report_id>")
def api_get_report(report_id: str):
    record = db.get_submission(report_id)
    if not record:
        return jsonify({"error": "Report not found"}), 404
    return jsonify(record)


@app.delete("/api/reports/<report_id>")
def api_delete_report(report_id: str):
    deleted = db.delete_submission(report_id)
    if not deleted:
        return jsonify({"error": "Report not found"}), 404
    return jsonify({"deleted": True, "id": report_id})


@app.post("/api/chat")
def api_chat():
    payload = request.get_json(silent=True) or {}
    message = (payload.get("message") or "").strip()
    session_id = (payload.get("sessionId") or "default").strip()[:64]
    if not message:
        return jsonify({"error": "Message cannot be empty"}), 400

    reply = chatbot.find_response(message)
    db.log_chat_message(session_id, message, reply, now_iso())
    return jsonify({"reply": reply, "sessionId": session_id})


# ------------------------------------------------------------
# FRONTEND STATIC FILES (for local full-stack run)
# ------------------------------------------------------------
@app.get("/")
def serve_index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/<path:path>")
def serve_static(path: str):
    if path.startswith("api/"):
        return jsonify({"error": "Endpoint not found"}), 404
    target = FRONTEND_DIR / path
    if target.is_file():
        return send_from_directory(FRONTEND_DIR, path)
    return send_from_directory(FRONTEND_DIR, "index.html")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "true").lower() == "true"
    print(f"PathFinder running at http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=debug)
