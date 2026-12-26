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