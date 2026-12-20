@echo off
cd /d "%~dp0"
title naerimak - close this window to quit
where python >nul 2>nul || (echo Python not found & pause & exit /b)
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start "" http://localhost:8182/"
python -m http.server 8182 --bind 127.0.0.1
pause
