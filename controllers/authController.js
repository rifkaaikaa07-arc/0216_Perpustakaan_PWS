const bcrypt = require('bcryptjs');
const { User, Pustakawan, RefreshToken } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess } = require('./helper');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshExpiryDate,
} = require('../config/jwt');

// Membuat sepasang token baru dan menyimpan hash refresh token di database
const issueTokens = async (user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await RefreshToken.create({
    user_id: user.id,
    token_hash: hashToken(refreshToken),
    expires_at: refreshExpiryDate(),
  });
  return { access_token: accessToken, refresh_token: refreshToken, token_type: 'Bearer' };
};

// USE CASE "Register" (anggota)  ->  POST /api/auth/register
// Akun yang mendaftar sendiri selalu menjadi anggota. Admin dibuat lewat seed, pustakawan dibuat admin.
exports.register = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ username, password: hashed, role: 'anggota' });
  return sendSuccess(res, { status: 201, message: 'Registrasi berhasil', data: user });
});

// USE CASE "Login" (admin, pustakawan, anggota)  ->  POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const user = await User.scope('withPassword').findOne({ where: { username } });

  // Pesan sengaja sama agar tidak membocorkan apakah username terdaftar
  const valid = user && (await bcrypt.compare(password, user.password));
  if (!valid) throw new AppError('Username atau password salah', 401);

  const tokens = await issueTokens(user);
  return sendSuccess(res, { message: 'Login berhasil', data: { user, ...tokens } });
});

// Tukar refresh token dengan pasangan token baru (rotasi)  ->  POST /api/auth/refresh
exports.refresh = asyncHandler(async (req, res) => {
  const { refresh_token: refreshToken } = req.body;
  const payload = verifyRefreshToken(refreshToken);

  const stored = await RefreshToken.findOne({ where: { token_hash: hashToken(refreshToken) } });
  if (!stored || stored.expires_at < new Date()) {
    throw new AppError('Refresh token tidak valid atau sudah dicabut', 401);
  }

  const user = await User.findByPk(payload.sub);
  if (!user) throw new AppError('Akun tidak ditemukan', 401);

  await stored.destroy(); // refresh token lama hanya boleh dipakai sekali
  const tokens = await issueTokens(user);
  return sendSuccess(res, { message: 'Token berhasil diperbarui', data: tokens });
});

// USE CASE "Logout"  ->  POST /api/auth/logout  (mencabut refresh token)
exports.logout = asyncHandler(async (req, res) => {
  await RefreshToken.destroy({ where: { token_hash: hashToken(req.body.refresh_token) } });
  return sendSuccess(res, { message: 'Logout berhasil' });
});

// Profil akun yang sedang login  ->  GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    include: [{ model: Pustakawan, as: 'pustakawan', attributes: ['id', 'nama', 'nip', 'no_telepon'] }],
  });
  return sendSuccess(res, { data: user });
});
