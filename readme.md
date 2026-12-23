#day 1
1. ERD : ![alt text](<ERD (2).png>)
2. USE CASE : ![alt text](<use case.png>)
3. Inisialisasi project Node.js dan instalasi dependency (`package.json`, `.gitignore`)
4. Konfigurasi environment (`.env.example`, `config/config.js`)
5. Koneksi database PostgreSQL dengan Sequelize (`config/db.js`)
6. Query pembuatan tabel dan data awal (`schema.sql`): users, pustakawan, distributor, buku, peminjaman, refresh_tokens
7. Model: User, Distributor, Pustakawan, Buku, Peminjaman, RefreshToken
8. Relasi antar tabel di `models/index.js`: User 1-1 Pustakawan, Pustakawan 1-N Buku, Distributor 1-N Buku, User 1-N Peminjaman, Buku 1-N Peminjaman