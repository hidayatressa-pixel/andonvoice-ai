@echo off
setlocal
cd /d "%~dp0"

set "PID_FILE=%~dp0.andon-local.pid"

if not exist "%PID_FILE%" (
  echo No Smart Andon PID file found.
  echo The server may already be stopped, or it was started manually.
  pause
  exit /b 0
)

set "SERVER_PID="
for /f "usebackq delims=" %%P in ("%PID_FILE%") do set "SERVER_PID=%%P"

if not defined SERVER_PID (
  echo ERROR: PID file is empty. Removing stale PID file.
  del "%PID_FILE%" >nul 2>nul
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$id=[int]%SERVER_PID%; $p=Get-CimInstance Win32_Process -Filter ('ProcessId = '+$id) -ErrorAction SilentlyContinue; if (-not $p) { Write-Output 'Server process is not running.'; exit 2 }; if ($p.CommandLine -notlike '*deployment\start-local.bat*') { Write-Output 'PID does not match the Smart Andon launcher; refusing to stop an unrelated process.'; exit 3 }; & taskkill.exe /PID $id /T /F; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }"
set "STOP_RESULT=%ERRORLEVEL%"

if "%STOP_RESULT%"=="0" (
  del "%PID_FILE%" >nul 2>nul
  echo Smart Andon server has been stopped.
) else if "%STOP_RESULT%"=="2" (
  del "%PID_FILE%" >nul 2>nul
  echo Stale PID file removed. Server was already stopped.
) else (
  echo Server was not stopped. Check the message above.
  pause
  exit /b %STOP_RESULT%
)

pause
exit /b 0
