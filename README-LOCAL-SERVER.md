# AndonVoice AI - Local Server (Windows)

## Cara menjalankan
1. Ekstrak ZIP repository ke folder lokal.
2. Klik dua kali `ON.bat`.
3. Pada penggunaan pertama, ON.bat otomatis membuat `.env`, memasang dependency (jika belum ada), dan melakukan build. Tidak perlu menjalankan installer deployment secara manual.
4. Setelah server aktif, akses `http://localhost:3000` di PC server.
5. Dari HP/PC lain pada Wi-Fi/LAN yang sama, akses `http://IP-PC-SERVER:3000`. Alamat LAN ditampilkan di jendela server.

## Mematikan
Klik dua kali `OFF.bat`. Script hanya menghentikan proses AndonVoice AI yang dikenali pada port 3000; proses lain tidak akan dihentikan.

## Konfigurasi
- Node.js 20+ harus sudah terpasang.
- Jika `.env` belum ada, ON.bat membuatnya dari `.env.example`.
- Lengkapi konfigurasi Firebase dan Telegram pada `.env` sesuai kebutuhan. Jangan unggah `.env` atau token rahasia ke GitHub.
- Server bind ke `0.0.0.0` agar perangkat pada jaringan lokal dapat mengaksesnya.
- Pastikan Windows Firewall mengizinkan Node.js/private network pada TCP port 3000.
- PC server dan perangkat client harus berada pada jaringan yang saling terhubung. IP server dapat berubah jika DHCP berubah; gunakan IP aktual yang ditampilkan oleh `ipconfig`.

## Catatan first run
Dependency tidak disertakan dalam ZIP agar repository tetap ringan. ON.bat mengunduh dan memasangnya otomatis satu kali saat pertama kali dijalankan; setelah itu ON.bat hanya menjalankan server.
