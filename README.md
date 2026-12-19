# PathFinder – Career Guidance Web Application

A full-stack career guidance platform for Indian students (After 10th, After 12th, During B.Tech, and After B.Tech).

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`frontend/`)
- **Backend:** Python 3 + Flask REST API (`backend/`)
- **Database:** SQLite (SQL schema in `backend/schema.sql`, auto-seeded from `backend/seed_data.json`)
- **Deployment Ready:** Netlify (`netlify.toml`) + GitHub + Render/Gunicorn (`render.yaml`, `Procfile`)

## Project Structure
```text
path finder/
├── frontend/
│   ├── index.html              # SPA shell (Home, Quiz, Results, Directory, Saved Reports, PathBot)
│   ├── css/styles.css          # Responsive dark-amber UI & print styles
│   ├── js/
│   │   ├── config.js           # Backend API URL configuration (for local vs Netlify)
│   │   ├── data.js             # Quiz steps, dynamic question bank, shared helpers
│   │   ├── api.js              # REST API client (with static fallback when offline)
│   │   ├── quiz.js             # Multi-step quiz & validation
│   │   ├── results.js          # Career report, roadmaps, colleges & courses renderer
│   │   ├── chatbot.js          # PathBot UI connected to /api/chat
│   │   └── app.js              # Router, live SQL Directory Explorer, Saved Reports
│   └── data/fallback_data.json # Static dataset fallback for standalone Netlify hosting
├── backend/
│   ├── app.py                  # Flask REST API & static file server
│   ├── db.py                   # SQLite connection, schema init, seed, CRUD queries
│   ├── engine.py               # Rule-based career scoring & filtering engine
│   ├── chatbot.py              # PathBot keyword + career lookup engine
│   ├── schema.sql              # Normalized SQL schema (8 tables)
│   ├── seed_data.json          # 45 careers, 141 colleges, 30 courses, 15 states, 21 bot topics
│   └── requirements.txt        # Python dependencies (Flask, flask-cors, gunicorn)
├── netlify.toml                # Netlify frontend deploy config
├── render.yaml                 # Render backend deploy config
├── Procfile                    # Gunicorn start command
├── run_app.bat                 # Windows one-click local launcher
└── PathFinder.html             # Original single-file HTML backup
```

## SQL Database Tables (`backend/schema.sql`)
- `careers` — 45 career profiles with streams, interests, marks thresholds, salaries, skills
- `colleges` — 141 Indian colleges across 15+ states with type, budget tier, entrance exams, ratings
- `courses` — 30 recommended courses & certifications
- `roadmaps` — Step-by-step career roadmaps
- `state_info` — State-wise entrance exams, scholarships, govt jobs, and career hubs
- `chatbot_kb` — PathBot Q&A knowledge base
- `quiz_submissions` — Persisted student quiz submissions & generated reports
- `chat_messages` — Persisted PathBot conversation logs

## Run Locally
Double-click `run_app.bat` **or** run in PowerShell:
```powershell
.\.venv\Scripts\python.exe backend\app.py
```
Then open **http://127.0.0.1:5000** in your browser.

To re-seed the SQL database manually:
```powershell
.\.venv\Scripts\python.exe backend\db.py
```

## REST API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server & database health check with row counts |
| `GET` | `/api/stats` | Live counts of careers, colleges, courses, reports |
| `GET` | `/api/careers` | Search/filter careers (`stream`, `field`, `q`) |
| `GET` | `/api/colleges` | Search/filter colleges (`state`, `type`, `stream`, `max_budget`, `q`) |
| `GET` | `/api/courses` | Search/filter courses (`category`, `level`, `q`) |
| `GET` | `/api/states` | All 15 state guidance records |
| `GET` | `/api/states/<state>` | Specific state guidance record |
| `POST` | `/api/suggest` | Score profile, save report in SQL, return recommendations |
| `GET` | `/api/reports` | List recent saved quiz reports |
| `GET` | `/api/reports/<id>` | Fetch a saved report by ID |
| `DELETE` | `/api/reports/<id>` | Delete a saved report |
| `POST` | `/api/chat` | Query PathBot and log message to SQL |

## Deploy to GitHub & Netlify (Next Step)
1. **Git:** Install Git from https://git-scm.com/download/win (if not already installed).
2. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial PathFinder full-stack web app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. **Frontend on Netlify:** Connect the GitHub repo in Netlify — `netlify.toml` automatically publishes `frontend/`.
   - Works immediately out of the box using `frontend/data/fallback_data.json` if no backend URL is set.
4. **Backend on Render (Optional for live cloud SQL API):** Create a Web Service from the same repo (Render auto-reads `render.yaml`), then paste the live Render URL into `frontend/js/config.js` as `API_BASE_URL` (and set `CORS_ORIGINS` to your Netlify URL).
