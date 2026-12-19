@echo off
cd /d "%~dp0"
echo Starting PathFinder Career Guidance System...
echo Open http://127.0.0.1:5000 in your browser.
".venv\Scripts\python.exe" backend\app.py
pause
