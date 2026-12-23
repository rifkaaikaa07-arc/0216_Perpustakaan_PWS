require('dotenv').config();

const toPositiveNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 3000,

  // Database PostgreSQL (lokal atau Supabase)
  db: {
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true', // Supabase mewajibkan SSL
  },

  // JSON Web Token
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshExpiresDays: toPositiveNumber(process.env.JWT_REFRESH_EXPIRES_DAYS, 7),
  },

  // Aturan peminjaman dan denda
  peminjaman: {
    masaPinjamHari: toPositiveNumber(process.env.MASA_PINJAM_HARI, 7),
    dendaPerHari: toPositiveNumber(process.env.DENDA_PER_HARI, 1000),
  },

  // Cloud storage untuk cover buku (opsional)
  supabase: {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_KEY,
    bucket: process.env.SUPABASE_BUCKET || 'cover-buku',
  },
};