const { User } = require('../models');
const { AppError, asyncHandler } = require('./errorMiddleware');
const { verifyAccessToken } = require('../config/jwt');

// AUTHENTICATION: memastikan request membawa access token (Bearer) yang valid
exports.authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Token tidak ditemukan. Gunakan header Authorization: Bearer <token>', 401);
  }

  const payload = verifyAccessToken(token); // error JWT ditangani errorHandler (401)
  const user = await User.findByPk(payload.sub);
  if (!user) throw new AppError('Akun tidak ditemukan atau sudah dihapus', 401);

  // Role diambil dari database (bukan dari token) agar perubahan role langsung berlaku
  req.user = { id: user.id, username: user.username, role: user.role };
  next();
});
