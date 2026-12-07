@echo off
REM 青汀镇 · 时光回廊 - local static server
cd /d "%~dp0"
echo Starting local server at http://localhost:8000 ...
echo Press Ctrl+C to stop.
start "" http://localhost:8000
python -m http.server 8000
