@echo off
REM Starts the local Briefcraft app. Double-click this file, or run it from a Command Prompt.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js 22 or newer from https://nodejs.org and run this again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing dependencies, one time only...
  call npm install
  if errorlevel 1 ( echo npm install failed. & pause & exit /b 1 )
)
if not exist .env (
  copy .env.example .env >nul
  echo Created .env. It uses the offline sample provider, so no key is needed.
)
start "" http://localhost:8787/app/
call npm run app
pause
