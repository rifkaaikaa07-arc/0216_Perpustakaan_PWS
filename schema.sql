-- =====================================================================
--  BAGIAN 1: TIPE ENUM
-- =====================================================================
CREATE TYPE enum_users_role AS ENUM ('admin', 'pustakawan', 'anggota');
CREATE TYPE enum_peminjaman_status AS ENUM ('dipinjam', 'menunggu_konfirmasi', 'dikembalikan');


-- =====================================================================
--  BAGIAN 2: TABEL
-- =====================================================================

-- USER (Id_User, Username, Password, Role)
CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  username    VARCHAR(50)     NOT NULL UNIQUE,
  password    VARCHAR(100)    NOT NULL,                 -- hash bcrypt, bukan teks asli
  role        enum_users_role NOT NULL DEFAULT 'anggota',
  created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- PUSTAKAWAN (Id_Pustakawan, Nama, NIP, No_Telepon)
-- user_id UNIQUE = relasi "Memiliki" User 1 - 1 Pustakawan
CREATE TABLE pustakawan (
  id          SERIAL PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  nip         VARCHAR(30)  NOT NULL UNIQUE,
  no_telepon  VARCHAR(20),
  user_id     INTEGER      NOT NULL UNIQUE
              REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- DISTRIBUTOR (Id_Distributor, Nama, Alamat, No_Telepon)
CREATE TABLE distributor (
  id          SERIAL PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  alamat      TEXT,
  no_telepon  VARCHAR(20),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- BUKU (Id_Buku, Judul, Penerbit, Kategori, Stok)
-- distributor_id = relasi "Memasok"; pustakawan_id = relasi "Mengelola"
-- Distributor / pustakawan dihapus -> bukunya tetap ada (kolom menjadi NULL)
CREATE TABLE buku (
  id              SERIAL PRIMARY KEY,
  judul           VARCHAR(200) NOT NULL,
  penerbit        VARCHAR(100),
  kategori        VARCHAR(50),
  stok            INTEGER      NOT NULL DEFAULT 0 CHECK (stok >= 0),
  cover_url       TEXT,
  distributor_id  INTEGER REFERENCES distributor (id) ON UPDATE CASCADE ON DELETE SET NULL,
  pustakawan_id   INTEGER REFERENCES pustakawan (id)  ON UPDATE CASCADE ON DELETE SET NULL,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- PEMINJAMAN (Id_Peminjaman, Tgl_Pinjam, Tgl_Kembali, Denda, Status)
-- user_id = relasi "Melakukan"; buku_id = buku yang dipinjam
-- RESTRICT: user / buku yang punya riwayat peminjaman tidak boleh dihapus
-- Batas pengembalian = tgl_pinjam + 7 hari (dihitung aplikasi, tidak disimpan)
CREATE TABLE peminjaman (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  buku_id      INTEGER NOT NULL REFERENCES buku (id)  ON UPDATE CASCADE ON DELETE RESTRICT,
  tgl_pinjam   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  tgl_kembali  TIMESTAMPTZ,
  denda        INTEGER     NOT NULL DEFAULT 0 CHECK (denda >= 0),
  status       enum_peminjaman_status NOT NULL DEFAULT 'dipinjam',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- REFRESH_TOKENS (pendukung autentikasi, menyimpan hash refresh token)
CREATE TABLE refresh_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER     NOT NULL REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
  token_hash  VARCHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEX untuk mempercepat pencarian dan relasi
CREATE INDEX idx_buku_judul           ON buku (judul);
CREATE INDEX idx_buku_kategori        ON buku (kategori);
CREATE INDEX idx_buku_distributor     ON buku (distributor_id);
CREATE INDEX idx_buku_pustakawan      ON buku (pustakawan_id);
CREATE INDEX idx_peminjaman_user      ON peminjaman (user_id);
CREATE INDEX idx_peminjaman_buku      ON peminjaman (buku_id);
CREATE INDEX idx_peminjaman_status    ON peminjaman (status);
CREATE INDEX idx_refresh_tokens_user  ON refresh_tokens (user_id);


-- =====================================================================
--  BAGIAN 3: DATA AWAL (akun contoh + data contoh)
-- =====================================================================
INSERT INTO users (username, password, role) VALUES
  ('admin',       '$2a$10$S4SaLcRZEOP3zu/LcQAsr.NhGK6tnOc.X077TRJppVGDFJCCCDkTO', 'admin'),       -- admin123
  ('pustakawan1', '$2a$10$qrB3bGrpatc4YfgIEDP20OhUpWd9Y.zJSvvnXWbIvgIEME48.K64a', 'pustakawan'),  -- pustakawan123
  ('anggota1',    '$2a$10$Vl5KFbBkEFMSZ2JwZQXHRO0bpSmrsi2REomlVdYX5Bk5y6gCiTh/i', 'anggota');     -- anggota123

INSERT INTO pustakawan (nama, nip, no_telepon, user_id)
SELECT 'Siti Rahmawati', '198704122010012001', '081234567890', id
  FROM users WHERE username = 'pustakawan1';

INSERT INTO distributor (nama, alamat, no_telepon) VALUES
  ('PT Gramedia Distribusi', 'Jl. Palmerah Barat No. 29, Jakarta', '021-5365-0110');

INSERT INTO buku (judul, penerbit, kategori, stok, distributor_id, pustakawan_id)
SELECT b.judul, b.penerbit, b.kategori, b.stok, d.id, p.id
  FROM (VALUES
        ('Laskar Pelangi',                  'Bentang Pustaka',              'Novel',     5),
        ('Pemrograman Web dengan Node.js',  'Informatika',                  'Teknologi', 3),
        ('Sejarah Indonesia Modern',        'Gadjah Mada University Press', 'Sejarah',   2)
       ) AS b (judul, penerbit, kategori, stok)
 CROSS JOIN (SELECT id FROM distributor WHERE nama = 'PT Gramedia Distribusi') d
 CROSS JOIN (SELECT id FROM pustakawan  WHERE nip  = '198704122010012001')     p;


-- =====================================================================
--  BAGIAN 4: QUERY CONTOH (untuk demo / presentasi)
--  Hapus tanda komentar pada query yang ingin dicoba.
-- =====================================================================

-- 4.1 Daftar buku beserta distributor dan pustakawan yang mengelola (JOIN 3 tabel)
-- SELECT b.id, b.judul, b.kategori, b.stok, d.nama AS distributor, p.nama AS pustakawan
--   FROM buku b
--   LEFT JOIN distributor d ON d.id = b.distributor_id
--   LEFT JOIN pustakawan  p ON p.id = b.pustakawan_id
--  ORDER BY b.judul;

-- 4.2 Pustakawan beserta akun login-nya (relasi 1-1)
-- SELECT p.id, p.nama, p.nip, u.username, u.role
--   FROM pustakawan p JOIN users u ON u.id = p.user_id;

-- 4.3 Pencarian buku berdasarkan judul / penerbit (tanpa membedakan huruf besar-kecil)
-- SELECT * FROM buku WHERE judul ILIKE '%node%' OR penerbit ILIKE '%node%';

-- 4.4 Buku yang stoknya menipis
-- SELECT judul, stok FROM buku WHERE stok <= 2 ORDER BY stok;

-- 4.5 Peminjaman yang sedang berjalan beserta batas pengembalian dan estimasi denda (Rp1.000/hari)
-- SELECT p.id, u.username, b.judul, p.tgl_pinjam,
--        p.tgl_pinjam + INTERVAL '7 days' AS jatuh_tempo,
--        GREATEST(0, CEIL(EXTRACT(EPOCH FROM (NOW() - (p.tgl_pinjam + INTERVAL '7 days'))) / 86400)) * 1000 AS denda_saat_ini
--   FROM peminjaman p
--   JOIN users u ON u.id = p.user_id
--   JOIN buku  b ON b.id = p.buku_id
--  WHERE p.status <> 'dikembalikan';

-- 4.6 Total denda per anggota (dari peminjaman yang sudah dikonfirmasi)
-- SELECT u.username, SUM(p.denda) AS total_denda
--   FROM peminjaman p JOIN users u ON u.id = p.user_id
--  WHERE p.status = 'dikembalikan'
--  GROUP BY u.username
-- HAVING SUM(p.denda) > 0
--  ORDER BY total_denda DESC;

-- 4.7 Lima buku paling sering dipinjam
-- SELECT b.judul, COUNT(p.id) AS jumlah_dipinjam
--   FROM peminjaman p JOIN buku b ON b.id = p.buku_id
--  GROUP BY b.id, b.judul
--  ORDER BY jumlah_dipinjam DESC, b.judul
--  LIMIT 5;

-- 4.8 Jumlah peminjaman per status (ringkasan laporan)
-- SELECT status, COUNT(*) AS jumlah FROM peminjaman GROUP BY status;

-- 4.9 Mengubah role / reset password manual (password harus berupa hash bcrypt)
-- UPDATE users SET role = 'anggota' WHERE username = 'namauser';
