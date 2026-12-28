#day 1
1. ERD : ![alt text](<ERD (2).png>)
2. USE CASE : ![alt text](<use case.png>)
3. Inisialisasi project Node.js dan instalasi dependency (`package.json`, `.gitignore`)
4. Konfigurasi environment (`.env.example`, `config/config.js`)
5. Koneksi database PostgreSQL dengan Sequelize (`config/db.js`)
6. Query pembuatan tabel dan data awal (`schema.sql`): users, pustakawan, distributor, buku, peminjaman, refresh_tokens
7. Model: User, Distributor, Pustakawan, Buku, Peminjaman, RefreshToken
8. Relasi antar tabel di `models/index.js`: User 1-1 Pustakawan, Pustakawan 1-N Buku, Distributor 1-N Buku, User 1-N Peminjaman, Buku 1-N Peminjaman

#day 2
1. Penanganan error terpusat (`errorMiddleware.js`) dengan format respons error yang seragam
2. Validasi input menggunakan Joi (`validators.js`, `validateMiddleware.js`)
3. JWT access token dan refresh token (`config/jwt.js`)
4. Middleware autentikasi (`authMiddleware.js`) dan otorisasi role (`roleMiddleware.js`)
5. Helper format respons dan paginasi (`controllers/helper.js`)

#day 3
1. Auth: register (anggota), login, refresh token (rotasi), logout, profil saya
2. CRUDS Anggota (admin)
3. CRUDS Distributor (admin menulis, admin dan pustakawan membaca)
4. CRUDS Pustakawan (admin) yang sekaligus membuat akun login dalam satu transaksi

#day 4
1. Upload cover buku ke Supabase Storage (Multer, maksimal 2 MB, jpeg/png/webp)
2. CRUDS Buku (pustakawan menulis; semua role membaca dan mencari)
3. Peminjaman: pinjam (cek stok dengan row lock), kembalikan, konfirmasi pengembalian, perhitungan denda
4. Laporan peminjaman untuk admin (ringkasan per status, total denda, 5 buku terpopuler, filter tanggal)

#day 5
1. Rute autentikasi `/api/auth`
2. Rute utama `/api` beserta pembatasan role sesuai use case diagram
3. Entry point `index.js` (siap dijalankan lokal maupun di Vercel)
4. Dokumentasi Swagger/OpenAPI di `/api-docs`
5. Konfigurasi deploy Vercel (`vercel.json`) dan database Supabase
6. Lengkapi README: cara menjalankan, akun demo, daftar endpoint, tautan

---

# Perpustakaan API

Web service sistem perpustakaan untuk Final Project Pengembangan Web Service.

- Repository : https://github.com/rifkaaikaa07-arc/0216_Perpustakaan_PWS.git
- Deploy (Vercel) : 0216-perpustakaan-pws.vercel.app
- Swagger UI : https://0216-perpustakaan-pws.vercel.app/api-docs
- ERD (G-Docs) : https://docs.google.com/document/d/15NMUqFO5MxBxKDI4g5qndKU1F52GG6QLI3CkZURAbp8/edit?usp=sharing
- Use Case (G-Docs) : https://docs.google.com/document/d/1s_ZyVua5fGyU5dfDp43AxqAfcphUFR-XpSp_SzRkR9Y/edit?usp=sharing

# Gambaran umum
Perpustakaan API adalah layanan backend (REST API) untuk mengelola data buku, peminjaman, anggota, pustakawan, dan distributor pada sebuah perpustakaan. Aplikasi ini tidak memiliki tampilan web sendiri; semua interaksi dilakukan lewat endpoint JSON yang didokumentasikan di Swagger UI.

Fitur utama:
- Autentikasi JWT dengan access token berumur pendek dan refresh token yang dirotasi.
- Otorisasi berbasis role: `admin`, `pustakawan`, `anggota`.
- CRUD anggota, pustakawan, distributor, dan buku.
- Pencarian dan filter buku dengan paginasi.
- Upload cover buku ke cloud storage (Supabase Storage).
- Peminjaman buku dengan penguncian stok (row lock), pengembalian, konfirmasi pustakawan, dan perhitungan denda otomatis.
- Laporan peminjaman untuk admin: ringkasan status, total denda, 5 buku terpopuler, filter tanggal.

## Teknologi
Node.js, Express, PostgreSQL (Supabase), Sequelize, JWT (access + refresh token), bcryptjs, Joi, Multer + Supabase Storage, Swagger/OpenAPI, Vercel.

## Role
| Role | Hak akses |
|---|---|
| admin | Kelola pustakawan, anggota, distributor; lihat laporan peminjaman; lihat dan cari buku |
| pustakawan | Kelola buku; konfirmasi pengembalian (denda dihitung otomatis); lihat distributor |
| anggota | Register; lihat dan cari buku; pinjam, kembalikan; riwayat peminjaman; lihat denda |

## ERD dan relasi tabel

Diagram ERD tersedia di file `ERD (2).png` dan Google Docs pada tautan di bagian atas.

Tabel dan relasi utama:

| Relasi | Kardinialitas | Foreign key | Perilaku saat induk dihapus |
|---|---|---|---|
| User - Pustakawan ("Memiliki") | 1 - 1 | `pustakawan.user_id` (UNIQUE) | RESTRICT |
| Distributor - Buku ("Memasok") | 1 - N | `buku.distributor_id` | SET NULL |
| Pustakawan - Buku ("Mengelola") | 1 - N | `buku.pustakawan_id` | SET NULL |
| User - Peminjaman ("Melakukan") | 1 - N | `peminjaman.user_id` | RESTRICT |
| Buku - Peminjaman | 1 - N | `peminjaman.buku_id` | RESTRICT |
| User - RefreshToken | 1 - N | `refresh_tokens.user_id` | CASCADE |

Penjelasan:
- Satu akun user hanya bisa menjadi satu pustakawan (kolom `user_id` unik).
- Satu buku dikelola satu pustakawan dan dipasok satu distributor. Jika pustakawan atau distributor dihapus, buku tetap ada dan kolom relasinya menjadi `NULL`.
- User dengan role `anggota` bisa punya banyak peminjaman. User yang sudah punya riwayat peminjaman tidak bisa dihapus (RESTRICT).
- Buku yang sudah punya riwayat peminjaman tidak bisa dihapus (RESTRICT).
- Refresh token disimpan sebagai hash SHA-256 (64 karakter hex) dan dihapus otomatis bila akun user dihapus.

## Cara menjalankan (lokal)
```powershell
npm install
copy .env.example .env
# isi DATABASE_URL dan dua secret JWT di .env
# buat database "perpustakaan", lalu jalankan schema.sql (psql / pgAdmin / Supabase SQL Editor)
npm run dev
```
Server: http://localhost:3000 , Swagger: http://localhost:3000/api-docs

## Akun demo (hanya untuk demo, dari schema.sql)
| Username | Password | Role |
|---|---|---|
| admin | admin123 | admin |
| pustakawan1 | pustakawan123 | pustakawan |
| anggota1 | anggota123 | anggota |

## Aturan peminjaman
- Masa pinjam 7 hari (`MASA_PINJAM_HARI`), jatuh tempo dihitung dari tanggal pinjam.
- Denda Rp1.000 per hari keterlambatan (`DENDA_PER_HARI`), dihitung saat pustakawan mengonfirmasi pengembalian.
- Status: `dipinjam` -> `menunggu_konfirmasi` -> `dikembalikan`.
- Stok berkurang saat dipinjam dan bertambah saat pengembalian dikonfirmasi.

## Endpoint utama
| Method | Path | Role |
|---|---|---|
| POST | /api/auth/register | publik (selalu menjadi anggota) |
| POST | /api/auth/login | publik |
| POST | /api/auth/refresh | publik (kirim refresh token) |
| POST | /api/auth/logout | publik (kirim refresh token yang dicabut) |
| GET | /api/auth/me | login |
| GET | /api/health | publik |
| GET | /api/buku?search=&kategori=&tersedia=&page=&limit= | semua role (wajib login) |
| GET | /api/buku/:id | semua role (wajib login) |
| POST / PUT / DELETE | /api/buku , /api/buku/:id | pustakawan |
| POST | /api/buku/:id/cover | pustakawan (multipart, field `cover`) |
| GET | /api/distributor , /api/distributor/:id | admin, pustakawan |
| POST / PUT / DELETE | /api/distributor , /api/distributor/:id | admin |
| GET / POST / PUT / DELETE | /api/pustakawan , /api/pustakawan/:id | admin |
| GET / POST / PUT / DELETE | /api/anggota , /api/anggota/:id | admin |
| POST | /api/peminjaman | anggota (pinjam buku) |
| GET | /api/peminjaman , /api/peminjaman/:id | semua role (anggota hanya miliknya) |
| GET | /api/peminjaman/denda | anggota |
| PUT | /api/peminjaman/:id/kembalikan | anggota |
| PUT | /api/peminjaman/:id/konfirmasi | pustakawan |
| DELETE | /api/peminjaman/:id | admin (hanya yang sudah dikembalikan) |
| GET | /api/laporan/peminjaman | admin |

Aturan penting:
- Refresh token tidak boleh dipakai di header `Authorization`. Kalau dipakai, verifikasi dengan secret yang berbeda gagal dan API menjawab `401` "Token tidak valid". Jika secret keduanya sama, token bisa lolos verifikasi tetapi tetap bukan access token yang benar.
- Refresh token disimpan di tabel `refresh_tokens` dalam bentuk hash SHA-256. Teks asli token tidak pernah disimpan.
- Setiap `POST /api/auth/refresh` menghapus refresh token lama dan menerbitkan pasangan token baru (rotasi, sekali pakai). Memakai refresh token lama untuk kedua kalinya akan ditolak.
- `POST /api/auth/logout` menghapus hash refresh token dari database, jadi token itu tidak bisa dipakai lagi.
- Role pada `req.user` diambil dari database, bukan dari payload token. Perubahan role langsung berlaku tanpa menunggu token kedaluwarsa.