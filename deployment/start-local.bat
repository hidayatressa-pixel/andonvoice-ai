@echo off
setlocal
cd /d "%~dp0.."

if not exist ".env" (
  echo ERROR: .env is missing. Run deployment\install-local.bat first.
  pause
  exit /b 1
)

if not exist "dist\server.cjs" (
  echo Production build not found. Building now...
  call npm run build
  if errorlevel 1 (
    echo ERROR: Build failed.
    pause
    exit /b 1
  )
)

set NODE_ENV=production
if "%PORT%"=="" set PORT=3000

echo Starting AndonVoice AI on port %PORT%...
echo Local URL: http://localhost:%PORT%
echo LAN URL: use this server PC's IPv4 address, port %PORT%.
echo Keep this window open while the service is running.
call npm start
