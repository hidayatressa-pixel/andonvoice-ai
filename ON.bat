@echo off
setlocal
cd /d "%~dp0"
title AndonVoice AI - ON

echo ==========================================
echo        ANDONVOICE AI - LOCAL SERVER
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js belum terpasang. Install Node.js 20 atau lebih baru.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm tidak ditemukan. Periksa instalasi Node.js.
  pause
  exit /b 1
)

if not exist ".env" (
  echo [INFO] Membuat .env dari template...
  copy ".env.example" ".env" >nul
  echo [INFO] Isi konfigurasi Firebase dan Telegram di file .env bila diperlukan.
)

if not exist "node_modules\express\package.json" (
  echo [INFO] Menyiapkan dependency pertama kali. Proses ini otomatis dan hanya sekali.
  call npm ci
  if errorlevel 1 (
    echo [ERROR] Instalasi dependency gagal. Periksa koneksi internet.
    pause
    exit /b 1
  )
)

if not exist "dist\server.cjs" (
  echo [INFO] Build aplikasi pertama kali...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build gagal.
    pause
    exit /b 1
  )
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue; if($c){exit 0}else{exit 1}"
if not errorlevel 1 (
  echo [INFO] Port 3000 sudah digunakan. Server mungkin sudah aktif.
  start "" "http://localhost:3000"
  pause
  exit /b 0
)

echo [INFO] Menyalakan server...
start "AndonVoice AI Server" cmd /k "cd /d ""%~dp0"" && set NODE_ENV=production && npm start"

timeout /t 4 /nobreak >nul
echo.
echo [INFO] Cek alamat LAN server:
ipconfig | findstr /i "IPv4"
echo.
echo [INFO] Buka di PC ini: http://localhost:3000
echo [INFO] Dari perangkat Wi-Fi yang sama: http://IP-PC-SERVER:3000
start "" "http://localhost:3000"
echo.
echo Server berjalan di jendela AndonVoice AI Server.
echo Gunakan OFF.bat untuk mematikannya.
pause
