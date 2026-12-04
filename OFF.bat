@echo off
setlocal
title AndonVoice AI - OFF

echo ==========================================
echo        ANDONVOICE AI - STOP SERVER
echo ==========================================

powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue; if(-not $c){Write-Host 'Tidak ada server yang mendengarkan pada port 3000.'; exit 0}; $ids=$c.OwningProcess | Sort-Object -Unique; foreach($id in $ids){$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$id); if($p.CommandLine -match 'dist[\\/]+server\\.cjs|npm start'){Stop-Process -Id $id -Force; Write-Host ('Server Andon dihentikan. PID '+$id)} else {Write-Host ('Port 3000 dipakai proses lain (PID '+$id+'). Tidak dihentikan demi keamanan.')}}"

echo.
pause
