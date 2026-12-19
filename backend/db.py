"""Database layer (SQLite) for PathFinder Career Guidance System."""

import json
import os
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("PATHFINDER_DB_PATH", str(BASE_DIR / "pathfinder.db")))
SCHEMA_PATH = BASE_DIR / "schema.sql"
SEED_PATH = BASE_DIR / "seed_data.json"

HIGH_HARDWORK = {
    "mbbs", "ca", "ias", "vlsi", "ai_ml", "research", "law", "gate_mtech", "ms_abroad"
}
MED_HARDWORK = {
    "cse", "data_science", "ece", "mech", "mba_finance", "investment_banking", "biotech", "cs"
}


def get_hardwork_level(career_id: str) -> int:
    if career_id in HIGH_HARDWORK:
        return 3
    if career_id in MED_HARDWORK:
        return 2
    return 1


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(force_reseed: bool = False) -> None:
    """Create schema if missing and seed static reference tables once."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_connection() as conn:
        schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
        conn.executescript(schema_sql)

        career_count = conn.execute("SELECT COUNT(*) FROM careers").fetchone()[0]
        if career_count == 0 or force_reseed:
            seed_db(conn, clear_existing=force_reseed)


def seed_db(conn: sqlite3.Connection, clear_existing: bool = False) -> None:
    data = json.loads(SEED_PATH.read_text(encoding="utf-8"))

    if clear_existing:
        for table in ("careers", "colleges", "courses", "roadmaps", "state_info", "chatbot_kb"):
            conn.execute(f"DELETE FROM {table}")

    for c in data["careers"]:
        conn.execute(
            """
            INSERT OR REPLACE INTO careers (
                id, name, icon, streams, interests, min_marks_10, min_marks_12,
                entrances, field, salary, growth, duration, description,
                skills, companies, alternates, hardwork_level
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                c["id"],
                c["name"],
                c["icon"],
                json.dumps(c.get("stream", [])),
                json.dumps(c.get("interest", [])),
                c.get("minMarks10"),
                c.get("minMarks12"),
                json.dumps(c.get("entrances", [])),
                c.get("field", ""),
                c.get("salary", ""),
                c.get("growth", ""),
                c.get("duration", ""),
                c.get("description", ""),
                json.dumps(c.get("skills", [])),
                json.dumps(c.get("companies", [])),
                json.dumps(c.get("alternates", [])),
                get_hardwork_level(c["id"]),
            ),
        )

    for col in data["colleges"]:
        conn.execute(
            """
            INSERT OR IGNORE INTO colleges (
                name, location, state, type, budget, budget_num,
                streams, min_rank, entrance_exam, rating, courses
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                col["name"],
                col["location"],
                col["state"],
                col["type"],
                col["budget"],
                col["budgetNum"],
                json.dumps(col.get("streams", [])),
                col.get("minRank"),
                col.get("jeeType"),
                col.get("rating", 3),
                json.dumps(col.get("courses", [])),
            ),
        )

    for crs in data["courses"]:
        conn.execute(
            """
            INSERT OR IGNORE INTO courses (
                title, platform, level, duration, categories, description
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                crs["title"],
                crs["platform"],
                crs["level"],
                crs["duration"],
                json.dumps(crs.get("category", [])),
                crs.get("description", ""),
            ),
        )

    roadmap_count = conn.execute("SELECT COUNT(*) FROM roadmaps").fetchone()[0]
    if roadmap_count == 0 or clear_existing:
        conn.execute("DELETE FROM roadmaps")
        for career_id, steps in data["roadmaps"].items():
            for idx, step in enumerate(steps):
                conn.execute(
                    """
                    INSERT INTO roadmaps (career_id, step_order, icon, title, description)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (career_id, idx, step["icon"], step["title"], step["desc"]),
                )

    for state, info in data["state_info"].items():
        conn.execute(
            """
            INSERT OR REPLACE INTO state_info (state, eng, med, other_exams, gov, aid, hubs)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                state,
                info.get("eng", ""),
                info.get("med", ""),
                info.get("other", ""),
                info.get("gov", ""),
                info.get("aid", ""),
                info.get("hubs", ""),
            ),
        )

    kb_count = conn.execute("SELECT COUNT(*) FROM chatbot_kb").fetchone()[0]
    if kb_count == 0 or clear_existing:
        conn.execute("DELETE FROM chatbot_kb")
        for entry in data["chatbot_kb"]:
            conn.execute(
                """
                INSERT INTO chatbot_kb (keywords, priority, response)
                VALUES (?, ?, ?)
                """,
                (
                    json.dumps(entry.get("keywords", [])),
                    entry.get("priority", 5),
                    entry.get("response", ""),
                ),
            )

    conn.commit()


def row_to_career(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "icon": row["icon"],
        "stream": json.loads(row["streams"]),
        "interest": json.loads(row["interests"]),
        "minMarks10": row["min_marks_10"],
        "minMarks12": row["min_marks_12"],
        "entrances": json.loads(row["entrances"]),
        "field": row["field"],
        "salary": row["salary"],
        "growth": row["growth"],
        "duration": row["duration"],
        "description": row["description"],
        "skills": json.loads(row["skills"]),
        "companies": json.loads(row["companies"]),
        "alternates": json.loads(row["alternates"]),
        "hardworkLevel": row["hardwork_level"],
    }


def row_to_college(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "location": row["location"],
        "state": row["state"],
        "type": row["type"],
        "budget": row["budget"],
        "budgetNum": row["budget_num"],
        "streams": json.loads(row["streams"]),
        "minRank": row["min_rank"],
        "jeeType": row["entrance_exam"],
        "rating": row["rating"],
        "courses": json.loads(row["courses"]),
    }


def row_to_course(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "platform": row["platform"],
        "level": row["level"],
        "duration": row["duration"],
        "category": json.loads(row["categories"]),
        "description": row["description"],
    }


def fetch_all_careers() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM careers ORDER BY name ASC").fetchall()
        return [row_to_career(r) for r in rows]


def fetch_colleges(
    state: str = "",
    college_type: str = "",
    stream: str = "",
    max_budget: int | None = None,
    query: str = "",
) -> list[dict]:
    clauses = []
    params = []

    if state:
        clauses.append("state = ?")
        params.append(state)
    if college_type and college_type.lower() != "all":
        clauses.append("type = ?")
        params.append(college_type)
    if max_budget is not None:
        clauses.append("budget_num <= ?")
        params.append(max_budget)
    if query:
        like = f"%{query.strip()}%"
        clauses.append("(name LIKE ? OR location LIKE ? OR state LIKE ? OR entrance_exam LIKE ? OR courses LIKE ?)")
        params.extend([like, like, like, like, like])

    sql = "SELECT * FROM colleges"
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY rating DESC, budget_num ASC, name ASC"

    with get_connection() as conn:
        rows = conn.execute(sql, params).fetchall()
        colleges = [row_to_college(r) for r in rows]

    if stream and stream.lower() != "all":
        colleges = [c for c in colleges if stream in c["streams"] or "all" in c["streams"]]

    return colleges


def fetch_all_courses() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM courses ORDER BY id ASC").fetchall()
        return [row_to_course(r) for r in rows]


def fetch_roadmap(career_id: str) -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT icon, title, description FROM roadmaps WHERE career_id = ? ORDER BY step_order ASC",
            (career_id,),
        ).fetchall()
        if not rows:
            rows = conn.execute(
                "SELECT icon, title, description FROM roadmaps WHERE career_id = 'default' ORDER BY step_order ASC"
            ).fetchall()
        return [{"icon": r["icon"], "title": r["title"], "desc": r["description"]} for r in rows]


def fetch_state_info(state: str | None = None) -> dict:
    with get_connection() as conn:
        if state:
            row = conn.execute("SELECT * FROM state_info WHERE state = ?", (state,)).fetchone()
            if not row:
                return {}
            return {
                "state": row["state"],
                "eng": row["eng"],
                "med": row["med"],
                "other": row["other_exams"],
                "gov": row["gov"],
                "aid": row["aid"],
                "hubs": row["hubs"],
            }
        rows = conn.execute("SELECT * FROM state_info ORDER BY state ASC").fetchall()
        return {
            r["state"]: {
                "eng": r["eng"],
                "med": r["med"],
                "other": r["other_exams"],
                "gov": r["gov"],
                "aid": r["aid"],
                "hubs": r["hubs"],
            }
            for r in rows
        }


def fetch_chatbot_kb() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT keywords, priority, response FROM chatbot_kb").fetchall()
        return [
            {
                "keywords": json.loads(r["keywords"]),
                "priority": r["priority"],
                "response": r["response"],
            }
            for r in rows
        ]


def save_submission(report_id: str, profile: dict, results: dict, created_at: str) -> None:
    marks = profile.get("marks12") or profile.get("marks10")
    interests = profile.get("interest_all") or ([profile["interest"]] if profile.get("interest") else [])
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO quiz_submissions (
                id, student_name, stage, stream, marks, cgpa, budget, location,
                hardwork, interests, quiz_tags, hobby, dream_goal, entrance_exam,
                entrance_rank, preference, raw_profile, results, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report_id,
                profile.get("name", ""),
                profile.get("stage", ""),
                profile.get("stream", ""),
                marks,
                profile.get("cgpa"),
                profile.get("budget", ""),
                profile.get("location", ""),
                profile.get("hardwork", ""),
                json.dumps(interests),
                json.dumps(profile.get("quizTags", [])),
                profile.get("hobby", ""),
                profile.get("dreamGoal", ""),
                profile.get("entranceExam", ""),
                profile.get("entranceRank"),
                profile.get("preference", ""),
                json.dumps(profile),
                json.dumps(results),
                created_at,
            ),
        )
        conn.commit()


def list_submissions(limit: int = 20) -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, student_name, stage, stream, location, budget, results, created_at
            FROM quiz_submissions
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    out = []
    for r in rows:
        results = json.loads(r["results"])
        top_career = results.get("primary", [{}])[0] if results.get("primary") else {}
        out.append(
            {
                "id": r["id"],
                "name": r["student_name"] or "Student",
                "stage": r["stage"],
                "stream": r["stream"] or "Not specified",
                "location": r["location"] or "Pan-India",
                "budget": r["budget"] or "",
                "topCareer": top_career.get("name", "—"),
                "topCareerIcon": top_career.get("icon", "🎯"),
                "matchScore": top_career.get("matchScore", 0),
                "createdAt": r["created_at"],
            }
        )
    return out


def get_submission(report_id: str) -> dict | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, raw_profile, results, created_at FROM quiz_submissions WHERE id = ?",
            (report_id,),
        ).fetchone()
    if not row:
        return None
    return {
        "id": row["id"],
        "profile": json.loads(row["raw_profile"]),
        "results": json.loads(row["results"]),
        "createdAt": row["created_at"],
    }


def delete_submission(report_id: str) -> bool:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM quiz_submissions WHERE id = ?", (report_id,))
        conn.commit()
        return cur.rowcount > 0


def log_chat_message(session_id: str, user_message: str, bot_response: str, created_at: str) -> None:
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO chat_messages (session_id, user_message, bot_response, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (session_id, user_message, bot_response, created_at),
        )
        conn.commit()


def get_stats() -> dict:
    with get_connection() as conn:
        return {
            "careers": conn.execute("SELECT COUNT(*) FROM careers").fetchone()[0],
            "colleges": conn.execute("SELECT COUNT(*) FROM colleges").fetchone()[0],
            "courses": conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0],
            "states": conn.execute("SELECT COUNT(*) FROM state_info").fetchone()[0],
            "reports": conn.execute("SELECT COUNT(*) FROM quiz_submissions").fetchone()[0],
        }


if __name__ == "__main__":
    init_db(force_reseed=True)
    print("Database initialized and seeded at:", DB_PATH)
    print("Stats:", get_stats())
