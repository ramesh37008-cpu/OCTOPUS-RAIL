@echo off
title OCTOPUS RAIL - Local Server
cd /d "%~dp0"
echo Starting OCTOPUS local server at http://localhost:8080/ ...
echo Press Ctrl+C in this window to stop the server.
start "" "http://localhost:8080/"
python server\rail_save_server.py
if errorlevel 1 (
  echo.
  echo Python was not found as "python". Trying "py"...
  py server\rail_save_server.py
)
pause
