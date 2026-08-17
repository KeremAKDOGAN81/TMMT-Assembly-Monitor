@echo off
REM TMMT Assembly Monitor ? start backend + frontend in separate windows
start "TMMT Backend" cmd /k "cd /d %~dp0 && .venv\Scripts\uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload"
timeout /t 2 /nobreak >nul
start "TMMT Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
echo.
echo Backend:  http://127.0.0.1:8000/docs
echo Frontend: http://localhost:5173
echo.
