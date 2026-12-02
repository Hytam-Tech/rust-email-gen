# TempMail Rust (`rust-email-gen`)

Aplikasi **Temporary Email Generator** berbasis **Laravel for Rust** (`laravel-rust`), **React 19**, **Inertia v3**, dan **Tailwind CSS v4** — hasil migrasi penuh dari aplikasi PHP Laravel [`NoviHe/email-generator`](https://github.com/NoviHe/email-generator).

Aplikasi ini memungkinkan pengguna membuat alamat email sementara (disposable) secara instan pada domain pribadi/cPanel catch-all, menerima email masuk melalui IMAP, membaca pesan HTML/Plain Text dengan aman, serta mendeteksi kode verifikasi/OTP secara otomatis.

---

## Fitur Utama

- **Generator Email Sementara:** Membuat alamat acak berformat `{adjective}.{noun}{100..9999}@{IMAP_DOMAIN}` dengan satu klik, dukungan batas maksimal per user (`EMAIL_MAX_PER_USER`), serta masa aktif otomatis (`EMAIL_EXPIRE_MINUTES`) atau permanen (`0`).
- **Sinkronisasi IMAP Catch-All:** Mengambil email masuk dari mailbox cPanel/IMAP melalui TLS/SSL (`ssl`, `tls`/STARTTLS, atau plain) menggunakan `imap` + `native-tls` + `mail-parser`, lengkap dengan pencocokan header `To`, `Cc`, `Delivered-To`, `Envelope-To`, `X-Delivered-To`, dan `X-Original-To`, serta throttled auto-sync agar server IMAP tidak terkena spam request.
- **Auto-Delete / Expunge Mailbox:** Jika `IMAP_DELETE_AFTER_FETCH=true`, email yang sudah tersimpan ke database otomatis dihapus dari mailbox IMAP agar kuota tetap hemat.
- **Deteksi Kode Verifikasi / OTP:** Halaman detail email (`EmailView`) otomatis mengekstrak kode verifikasi 4–8 digit / alfanumerik dari subject atau isi email dan menyediakan tombol **Copy Code**.
- **Inbox Real-Time Polling:** Dashboard polling setiap 15 detik dan halaman Inbox polling setiap 10 detik, ditambah endpoint JSON `/inbox/{generated_email}/check` dan tombol Refresh manual.
- **Tampilan Email Aman:** Body HTML dirender di dalam `<iframe>` dengan atribut `sandbox=""`, dilengkapi toggle ke tampilan Plain Text.
- **Super Admin Control Center (`/admin`):** Ringkasan 6 metrik sistem, status konfigurasi IMAP, tombol **Sync IMAP Now** dan **Clean Expired**, manajemen user (promote/demote admin & hapus user), daftar generated emails, serta inbound email logs dengan modal preview.
- **Autentikasi & Profil:** Register, Login (dengan *Remember Me* dan rate limit 5x/menit), Logout (dengan *Inertia History Encryption*), edit profil, ubah password, dan hapus akun.
- **CLI Commands & Scheduler:** Command siap pakai untuk fetch IMAP, cleanup email kedaluwarsa, simulasi email OTP masuk, tes koneksi IMAP, dan promosi Super Admin.

---

## Tech Stack

- **Backend:** Rust (Edition 2024, `rustc >= 1.99`), [Laravel for Rust](https://laravel.com/rust/docs) (`laravel-rust 0.1`)
- **IMAP & MIME:** `imap 2.4`, `native-tls 0.2`, `mail-parser 1.0`
- **Database:** SQLite (default lokal) atau PostgreSQL
- **Frontend:** React 19, TypeScript, Inertia v3 (`@inertiajs/react`), Tailwind CSS v4, Vite Plus (`vp`)

---

## Prasyarat

Pastikan perangkat sudah terpasang:
- **Rust** `>= 1.99` (`rustc` & `cargo` via [rustup](https://rustup.rs/))
- **Node.js** `>= 22.18` / `24.x` (untuk build & dev frontend)
- *(Opsional)* PostgreSQL jika tidak memakai SQLite

---

## Instalasi & Setup Lokal

1. **Salin file environment (jika belum ada):**
   ```powershell
   Copy-Item .env.example .env
   ```

2. **Install dependensi frontend dan build asset:**
   ```powershell
   npm install
   npm run build
   ```

3. **Generate `APP_KEY` dan jalankan migrasi database:**
   ```powershell
   cargo run -- key:generate
   cargo run -- migrate
   ```
   *(Secara default `.env` menggunakan SQLite di `storage/app/database.sqlite` sehingga tidak perlu server database terpisah.)*

4. **Jalankan aplikasi:**
   - **Mode Development** (menjalankan server Rust, queue worker, dan Vite HMR sekaligus):
     ```powershell
     npm run dev
     ```
   - **Mode Production / Single Binary** (menggunakan asset hasil `npm run build`):
     ```powershell
     cargo run
     ```
   Buka browser ke `http://localhost:8000`.

---

## Konfigurasi `.env`

### Aplikasi & Database

```ini
APP_NAME="TempMail Rust"
APP_ENV=local
APP_KEY=base64:...
APP_DEBUG=true
APP_URL=http://localhost:8000

# Default SQLite
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc

# Atau PostgreSQL
# DB_CONNECTION=postgres
# DATABASE_URL=postgres://postgres@127.0.0.1/laravel
```

### Konfigurasi IMAP & Email Generator

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `IMAP_HOST` | `localhost` | Hostname server IMAP (misal `mail.domainanda.com`). Auto-sync web aktif jika bukan `localhost` serta username & password terisi. |
| `IMAP_PORT` | `993` | Port IMAP (`993` untuk SSL, `143` untuk STARTTLS/plain). |
| `IMAP_ENCRYPTION` | `ssl` | Mode enkripsi: `ssl`, `tls` (STARTTLS), atau `none`. |
| `IMAP_USERNAME` | *(kosong)* | Email mailbox catch-all cPanel/IMAP. |
| `IMAP_PASSWORD` | *(kosong)* | Password mailbox IMAP. |
| `IMAP_DOMAIN` | `example.com` | Domain untuk alamat email yang digenerate (`user@IMAP_DOMAIN`). |
| `EMAIL_EXPIRE_MINUTES` | `0` | Masa aktif email dalam menit (`0` = permanen / tidak kedaluwarsa). |
| `EMAIL_MAX_PER_USER` | `0` | Maksimal email aktif per user (`0` = tidak terbatas). |
| `IMAP_DELETE_AFTER_FETCH` | `true` | `true` = hapus pesan dari mailbox IMAP setelah masuk DB; `false` = tandai `\Seen`. |

> **Setup Catch-All di cPanel:** Buat satu akun email penerima (misal `catchall@domainanda.com`), lalu aktifkan **Default Address / Catch-All** di cPanel agar semua email ke `*@domainanda.com` diteruskan ke akun tersebut, dan masukkan kredensialnya ke `.env`.

---

## Panduan Penggunaan

### 1. Pengguna Biasa
1. Buka `http://localhost:8000`, klik **Register** untuk membuat akun baru (otomatis masuk ke `/dashboard`).
2. Di halaman **Dashboard**, klik **Generate Email** untuk membuat alamat sementara baru `@IMAP_DOMAIN`.
3. Klik **Copy** untuk menyalin alamat, lalu gunakan saat mendaftar di layanan lain.
4. Klik **Inbox** untuk melihat daftar email masuk (auto-refresh setiap 10 detik).
5. Klik subjek email untuk membaca isi pesan; jika terdapat kode OTP/verifikasi, banner hijau di bagian atas akan menampilkan tombol **Copy Code**.
6. Klik ikon hapus pada Dashboard untuk menonaktifkan alamat sementara, atau pada Inbox untuk menghapus pesan tertentu.

### 2. Membuat / Mempromosikan Super Admin
Setelah mendaftarkan akun lewat halaman `/register`, promosikan user menjadi Super Admin lewat CLI:
```powershell
cargo run -- admin:promote user@example.com
```
Setelah itu menu **Admin Panel** akan muncul di navbar dan halaman `/admin` dapat diakses.

### 3. Simulasi Email Masuk Tanpa Server IMAP
Untuk menguji tampilan Inbox & deteksi kode OTP secara lokal tanpa server IMAP aktif:
1. Buat minimal satu alamat email di Dashboard.
2. Jalankan perintah simulasi (mengirim template email verifikasi acak dari Facebook, Instagram, atau Google):
   ```powershell
   # Kirim ke email aktif terbaru
   cargo run -- emails:simulate

   # Atau kirim ke alamat tertentu
   cargo run -- emails:simulate cool.tiger1234@example.com
   ```
3. Buka Inbox di browser untuk melihat email simulasi dan kode verifikasinya.

### 4. Daftar Perintah CLI & Scheduler

```powershell
# Tes koneksi & jumlah pesan di server IMAP
cargo run -- emails:test-connection

# Ambil email baru dari IMAP secara manual
cargo run -- emails:fetch

# Nonaktifkan email sementara yang sudah melewati expires_at
cargo run -- emails:cleanup

# Promosikan user menjadi Super Admin
cargo run -- admin:promote <email>

# Simulasi email OTP masuk
cargo run -- emails:simulate [email]

# Lihat semua route terdaftar
cargo run -- route:list
```

Scheduler otomatis di `src/console/mod.rs`:
- `emails:fetch` berjalan setiap **1 menit**
- `emails:cleanup` berjalan setiap **5 menit**

Jalankan scheduler di server production dengan `cargo run -- schedule:run` (via cron/Task Scheduler setiap menit) atau `cargo run -- schedule:work`.

---

## Daftar Route Utama

| Method | URI | Keterangan |
| --- | --- | --- |
| `GET` | `/` | Halaman utama (`Welcome`) |
| `GET` / `POST` | `/login`, `/register` | Autentikasi guest |
| `POST` | `/logout` | Keluar sesi |
| `GET` | `/dashboard` | Dashboard email aktif user |
| `POST` | `/emails/generate` | Generate alamat email sementara |
| `DELETE` | `/emails/{generated_email}` | Nonaktifkan alamat email |
| `GET` | `/inbox/{generated_email}` | Daftar email masuk |
| `GET` | `/inbox/{generated_email}/check` | Polling JSON email masuk |
| `GET` / `DELETE` | `/inbox/{generated_email}/{received_email}` | Baca (mark as read) / hapus pesan |
| `GET` / `PATCH` / `DELETE` | `/profile` | Kelola profil & hapus akun |
| `PUT` | `/password` | Ubah password |
| `GET` | `/admin` | Super Admin Control Center |
| `POST` | `/admin/users/{user}/toggle-admin` | Promote/demote admin |
| `DELETE` | `/admin/users/{user}` | Hapus user beserta datanya |
| `DELETE` | `/admin/emails/{generated_email}` | Hapus generated email |
| `DELETE` | `/admin/received-emails/{received_email}` | Hapus log email masuk |
| `POST` | `/admin/sync-imap` | Sinkronisasi IMAP manual |
| `POST` | `/admin/cleanup-expired` | Bersihkan email kedaluwarsa |

---

## Pengujian & Pemeriksaan Kode

```powershell
# Jalankan seluruh test integrasi Rust
cargo test

# Lint Rust dengan Clippy
cargo clippy --all-targets

# Format kode Rust
cargo fmt

# Typecheck, lint, dan build frontend
npm run types:check
npm run check
npm run build
```

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE.md).
