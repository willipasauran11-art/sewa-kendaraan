SEWA KENDARAAN MAKASSAR - penyewa + admin

FILE PENYEWA : index.html, style.css, script.js, sync.js
FILE ADMIN   : admin.html, admin.js
BERSAMA      : firebase-config.js (isi config Firebase), aturan-firestore.txt (tempel di Firestore > Rules)

CARA PAKAI
1. Isi firebase-config.js dengan config Firebase Anda.
2. Firebase > Authentication: aktifkan Email/Password dan Anonymous.
   Tambah user admin: admin@sewa.com + password pilihan Anda.
3. Firebase > Firestore Database: buat database, tempel isi aturan-firestore.txt di tab Rules, Publish.
4. Authentication > Settings > Authorized domains: tambahkan domain GitHub Pages Anda.
5. Unggah SEMUA file (satu folder, tanpa subfolder) ke repo GitHub, aktifkan Pages.
6. Penyewa : https://USERNAME.github.io/NAMA-REPO/
   Admin   : https://USERNAME.github.io/NAMA-REPO/admin.html
7. Login admin, klik "Isi 4 kendaraan contoh".
