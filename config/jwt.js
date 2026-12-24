const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('./config');
const { AppError } = require('../middleware/errorMiddleware');

const need = (value, name) => {
  if (!value) throw new AppError(`Konfigurasi ${name} belum diisi di file .env`, 500);
  return value;
};

// Access token: berumur pendek, dikirim di header Authorization pada setiap request
exports.signAccessToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, need(config.jwt.accessSecret, 'JWT_ACCESS_SECRET'), {
    expiresIn: config.jwt.accessExpires,
  });

// Refresh token: berumur panjang, hanya untuk meminta access token baru
exports.signRefreshToken = (user) =>
  jwt.sign({ sub: user.id, jti: crypto.randomUUID() }, need(config.jwt.refreshSecret, 'JWT_REFRESH_SECRET'), {
    expiresIn: `${config.jwt.refreshExpiresDays}d`,
  });

exports.verifyAccessToken = (token) => jwt.verify(token, need(config.jwt.accessSecret, 'JWT_ACCESS_SECRET'));
exports.verifyRefreshToken = (token) => jwt.verify(token, need(config.jwt.refreshSecret, 'JWT_REFRESH_SECRET'));

// Refresh token disimpan di database dalam bentuk hash (SHA-256), bukan teks asli
exports.hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

exports.refreshExpiryDate = () => new Date(Date.now() + config.jwt.refreshExpiresDays * 24 * 60 * 60 * 1000);
