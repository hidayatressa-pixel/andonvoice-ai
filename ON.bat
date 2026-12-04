@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

set "PID_FILE=%~dp0.andon-local.pid"
set "PORT=3000"

if exist "%PID_FILE%" (
  for /f "usebackq delims=" %%P in ("%PID_FILE%") do set "OLD_PID=%%P"
  if defined OLD_PID (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=Get-CimInstance Win32_Process -Filter 'ProcessId = !OLD_PID!' -ErrorAction SilentlyContinue; if ($p -and $p.CommandLine -like '*deployment\start-local.bat*') { exit 0 } else { exit 1 }"
    if not errorlevel 1 (
      echo Smart Andon appears to be starting or already running.
      echo Check http://localhost:%PORT%/api/health
      pause
      exit /b 0
    )
  )
  del "%PID_FILE%" >nul 2>nul
)

if not exist "deployment\start-local.bat" (
  echo ERROR: deployment\start-local.bat was not found.
  pause
  exit /b 1
)

echo Starting Smart Andon local server...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','""%~dp0deployment\start-local.bat""' -WorkingDirectory '%~dp0' -WindowStyle Minimized -PassThru; Set-Content -Path '%PID_FILE%' -Value $p.Id"
if errorlevel 1 (
  echo ERROR: Could not start the server process.
  pause
  exit /b 1
)

echo.
echo Server startup has been launched in a minimized window.
echo Allow time for the production build to finish.
echo Local URL: http://localhost:%PORT%
echo Health:    http://localhost:%PORT%/api/health
echo.
echo Use OFF.bat to stop the server.
timeout /t 3 /nobreak >nul
start "" "http://localhost:%PORT%"
exit /b 0
