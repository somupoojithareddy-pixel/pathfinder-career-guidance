-- PathFinder Career Guidance System - SQLite Schema

CREATE TABLE IF NOT EXISTS careers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    streams TEXT NOT NULL,           -- JSON array
    interests TEXT NOT NULL,         -- JSON array
    min_marks_10 INTEGER,
    min_marks_12 INTEGER,
    entrances TEXT NOT NULL,         -- JSON array
    field TEXT NOT NULL,
    salary TEXT NOT NULL,
    growth TEXT NOT NULL,
    duration TEXT NOT NULL,
    description TEXT NOT NULL,
    skills TEXT NOT NULL,            -- JSON array
    companies TEXT NOT NULL,         -- JSON array
    alternates TEXT NOT NULL,        -- JSON array
    hardwork_level INTEGER NOT NULL DEFAULT 2
);

CREATE TABLE IF NOT EXISTS colleges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    location TEXT NOT NULL,
    state TEXT NOT NULL,
    type TEXT NOT NULL,
    budget TEXT NOT NULL,
    budget_num INTEGER NOT NULL,
    streams TEXT NOT NULL,           -- JSON array
    min_rank INTEGER,
    entrance_exam TEXT,
    rating INTEGER NOT NULL DEFAULT 3,
    courses TEXT NOT NULL            -- JSON array
);

CREATE INDEX IF NOT EXISTS idx_colleges_state ON colleges(state);
CREATE INDEX IF NOT EXISTS idx_colleges_type ON colleges(type);
CREATE INDEX IF NOT EXISTS idx_colleges_budget_num ON colleges(budget_num);

CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL UNIQUE,
    platform TEXT NOT NULL,
    level TEXT NOT NULL,
    duration TEXT NOT NULL,
    categories TEXT NOT NULL,        -- JSON array
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roadmaps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    career_id TEXT NOT NULL,
    step_order INTEGER NOT NULL,
    icon TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_roadmaps_career ON roadmaps(career_id, step_order);

CREATE TABLE IF NOT EXISTS state_info (
    state TEXT PRIMARY KEY,
    eng TEXT NOT NULL,
    med TEXT NOT NULL,
    other_exams TEXT NOT NULL,
    gov TEXT NOT NULL,
    aid TEXT NOT NULL,
    hubs TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chatbot_kb (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keywords TEXT NOT NULL,          -- JSON array
    priority INTEGER NOT NULL DEFAULT 5,
    response TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_submissions (
    id TEXT PRIMARY KEY,
    student_name TEXT,
    stage TEXT NOT NULL,
    stream TEXT,
    marks REAL,
    cgpa REAL,
    budget TEXT,
    location TEXT,
    hardwork TEXT,
    interests TEXT,                  -- JSON array
    quiz_tags TEXT,                  -- JSON array
    hobby TEXT,
    dream_goal TEXT,
    entrance_exam TEXT,
    entrance_rank INTEGER,
    preference TEXT,
    raw_profile TEXT NOT NULL,       -- JSON object
    results TEXT NOT NULL,           -- JSON object
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_submissions_created ON quiz_submissions(created_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    user_message TEXT NOT NULL,
    bot_response TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_messages(session_id, created_at);
