@echo off
setlocal
cd /d "%~dp0.."

echo ==========================================
echo AndonVoice AI - Local Server Installation
echo ==========================================

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not in PATH.
  echo Install Node.js 20 LTS or later, then run this script again.
  pause
  exit /b 1
)

node -e "if (Number(process.versions.node.split('.')[0]) < 20) process.exit(1)"
if errorlevel 1 (
  echo ERROR: Node.js 20 or later is required.
  node --version
  pause
  exit /b 1
)

echo Detected Node.js:
node --version
echo Detected npm:
call npm --version

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Created .env from .env.example
) else (
  echo Existing .env found; leaving it unchanged.
)

echo.
echo Opening .env for configuration.
echo For the PT Firebase deployment set VITE_DATA_PROVIDER=firebase
echo and fill in the Firebase web configuration supplied by company IT.
echo Save and close Notepad before continuing.
start /wait notepad.exe ".env"

echo.
echo Installing dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo.
echo Building production application with the current .env...
call npm run build
if errorlevel 1 (
  echo ERROR: Build failed. Review the messages above.
  pause
  exit /b 1
)

echo.
echo Installation complete.
echo Next: run deployment\start-local.bat
pause
