MG STORE - Website Katalog HP Bekas (Full-Stack & Hardened Security)
====================================================================

ARSITEKTUR BARU
  server/          Backend Node.js + Express + SQLite (node:sqlite)
  public/          Frontend modern (index.html, admin.html, CSS, JS)
  data/            Database SQLite otomatis (mgstore.db)
  uploads/         Penyimpanan foto produk tervalidasi magic-bytes
  tests/           Suite uji keamanan otomatis (security.test.js)

CARA MENJALANKAN
  1. Buka terminal di folder mgstore
  2. Jalankan: npm start
  3. Buka website utama: http://localhost:3000
  4. Buka Panel Admin:   http://localhost:3000/admin

AKUN ADMIN AWAL (lihat file .env)
  Username : admin
  Password : MgStore#2026!Secure
  PENTING  : Segera ganti password di tab "Keamanan & Audit" setelah login pertama!

FITUR KEAMANAN (DEFENSE-IN-DEPTH)
  - Password hashing scrypt + random salt + timingSafeEqual
  - Account lockout otomatis (5x gagal login = terkunci 15 menit)
  - Rate limiting berlapis (global API, login, dan form publik)
  - Cookie sesi HttpOnly + SameSite=Strict + token hash SHA-256 + rotasi sesi
  - Proteksi CSRF (X-CSRF-Token) + verifikasi Origin/Referer
  - Content Security Policy (CSP) ketat tanpa inline script/style
  - Security headers lengkap (Helmet: X-Frame-Options DENY, nosniff, Permissions-Policy)
  - 100% SQL Prepared Statements (anti SQL Injection)
  - Upload gambar verifikasi magic-bytes binary (anti webshell & SVG XSS) + nama UUID
  - Honeypot anti-bot pada form Tukar Tambah / Pesan
  - Audit Log keamanan real-time di Panel Admin

MENJALANKAN TEST KEAMANAN OTOMATIS
  npm run test:security
