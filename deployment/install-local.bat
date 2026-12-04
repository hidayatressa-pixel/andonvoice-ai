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

for /f "tokens=1 delims=v" %%V in ('node --version') do set NODE_VERSION=%%V
echo Detected Node.js %NODE_VERSION%

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Created .env from .env.example
  echo IMPORTANT: Edit .env and configure Firebase before production use.
) else (
  echo Existing .env found; leaving it unchanged.
)

echo Installing dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo Building production application...
call npm run build
if errorlevel 1 (
  echo ERROR: Build failed. Review the messages above.
  pause
  exit /b 1
)

echo.
echo Installation complete.
echo Next: edit .env, then run deployment\start-local.bat
pause
