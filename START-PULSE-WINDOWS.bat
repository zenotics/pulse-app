@echo off
setlocal
cd /d "%~dp0"
title Pulse - Standalone

echo.
echo  PULSE - Standalone
echo  ------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Install Node.js 22 LTS from https://nodejs.org/
  echo Then run this file again.
  echo.
  pause
  exit /b 1
)

for /f "tokens=1" %%v in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%v
if not "%NODE_MAJOR%"=="22" (
  echo Recommended: Node.js 22 LTS. Detected major version %NODE_MAJOR%.
  echo Continuing anyway...
  echo.
)

if not exist "node_modules" (
  echo Installing Pulse dependencies. This may take several minutes...
  call npm install
  if errorlevel 1 (
    echo.
    echo INSTALL FAILED. The error is shown above.
    pause
    exit /b 1
  )
)

echo.
echo Starting Pulse at http://localhost:8080
echo Keep this window open while using Pulse.
echo Press Ctrl+C to stop Pulse.
echo.
call npm run dev
echo.
echo Pulse stopped. If an error appeared above, take a screenshot.
pause
