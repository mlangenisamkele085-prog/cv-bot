@echo off
title CV Bot launcher
cd /d "%~dp0"

rem Stop any copy of the bot and tunnel that is already running, so only one is live.
echo Stopping any old copy of the bot...
taskkill /F /FI "WINDOWTITLE eq CV Bot - keep open*" >nul 2>nul
taskkill /F /FI "WINDOWTITLE eq Public link - keep open*" >nul 2>nul
taskkill /F /IM cloudflared.exe >nul 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>nul
timeout /t 2 >nul

if not exist node_modules (
  echo Installing packages, one moment...
  call npm.cmd install
)
if not exist .env copy .env.example .env >nul

rem One-time install of Cloudflare Tunnel (gives the bot a public https link, no account needed)
set "CF=cloudflared"
where cloudflared >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\cloudflared\cloudflared.exe" (
    set "CF=%ProgramFiles%\cloudflared\cloudflared.exe"
  ) else if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" (
    set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
  ) else (
    echo Installing Cloudflare Tunnel - one time only...
    winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements
    if exist "%ProgramFiles%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles%\cloudflared\cloudflared.exe"
    if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
  )
)

if exist tunnel.log del tunnel.log

start "CV Bot - keep open" cmd /k npm.cmd start
timeout /t 3 >nul
start "Public link - keep open" cmd /k ""%CF%" tunnel --url http://localhost:3000 --logfile "%~dp0tunnel.log""

timeout /t 4 >nul
start "" http://localhost:3000

echo.
echo CV Bot is starting in two new windows. Keep both open.
echo The test chat is opening in your browser.
echo You can close this window.
timeout /t 10
