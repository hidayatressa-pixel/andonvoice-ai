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
      echo Checking http://localhost:%PORT%/api/health ...
      powershell -NoProfile -ExecutionPolicy Bypass -Command "$ready=$false; for($i=0;$i -lt 60;$i++){try{$r=Invoke-RestMethod -Uri 'http://localhost:%PORT%/api/health' -TimeoutSec 2; if($r.status -eq 'ok'){$ready=$true;break}}catch{}; Start-Sleep -Seconds 1}; if($ready){Start-Process 'http://localhost:%PORT%'; exit 0}else{Write-Host 'Server process exists, but health check did not respond within 60 seconds.'; exit 1}"
      if errorlevel 1 (
        echo.
        echo Server is not responding yet. Check the minimized server window for errors.
        pause
      )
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
echo Waiting for Smart Andon to finish building and start...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ready=$false; for($i=0;$i -lt 90;$i++){try{$r=Invoke-RestMethod -Uri 'http://localhost:%PORT%/api/health' -TimeoutSec 2; if($r.status -eq 'ok'){$ready=$true;break}}catch{}; Start-Sleep -Seconds 1}; if($ready){Write-Host 'Smart Andon is ready.'; Start-Process 'http://localhost:%PORT%'; exit 0}else{Write-Host 'Startup timed out. Check the minimized server window for the error.'; exit 1}"
if errorlevel 1 (
  echo.
  echo Smart Andon did not become ready. Check the minimized CMD window.
  echo You can also run deployment\start-local.bat directly to see the full error.
  pause
  exit /b 1
)

echo.
echo Smart Andon is running.
echo Local URL: http://localhost:%PORT%
echo Health:    http://localhost:%PORT%/api/health
echo Use OFF.bat to stop the server.
exit /b 0
