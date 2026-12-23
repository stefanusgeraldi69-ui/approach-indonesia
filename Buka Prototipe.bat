@echo off
title Penerbang.id
cd /d "%~dp0"
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
node web\server.mjs
pause
