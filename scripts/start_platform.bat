@echo off
title CipherShield AI - Platform Runner
echo ========================================================
echo        CipherShield AI - Starting Defense SOC
echo ========================================================
echo.

echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "CipherShield AI - Backend" cmd /k "cd /d %~dp0..\backend && venv\Scripts\activate && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo [2/2] Starting React Frontend on http://localhost:5173 ...
start "CipherShield AI - Frontend" cmd /k "cd /d %~dp0..\frontend && npm run dev"

echo.
echo ========================================================
echo Both Backend (Port 8000) and Frontend (Port 5173) are running!
echo Open your browser at: http://localhost:5173
echo.
echo Default Logins:
echo   Administrator: admin   / Admin@12345
echo   Threat Analyst: analyst / Analyst@12345
echo   Auditor/Viewer: viewer  / Viewer@12345
echo ========================================================
pause
