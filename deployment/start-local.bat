@echo off
setlocal
cd /d "%~dp0.."

if not exist ".env" (
  echo ERROR: .env is missing. Run deployment\install-local.bat first.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo ERROR: dependencies are missing. Run deployment\install-local.bat first.
  pause
  exit /b 1
)

echo Building with the latest .env configuration...
call npm run build
if errorlevel 1 (
  echo ERROR: Build failed. Server was not started.
  pause
  exit /b 1
)

set NODE_ENV=production
if "%PORT%"=="" set PORT=3000

echo.
echo Starting AndonVoice AI...
echo Local URL: http://localhost:%PORT%
echo Health:    http://localhost:%PORT%/api/health
echo LAN URL:   http://SERVER-LAN-IP:%PORT%
echo Keep this window open while the service is running.
call npm start
