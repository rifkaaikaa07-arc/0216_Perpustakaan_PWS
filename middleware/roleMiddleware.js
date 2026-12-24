const { AppError } = require('./errorMiddleware');

// AUTHORIZATION: membatasi akses berdasarkan role.
// Contoh: authorize('admin')  atau  authorize('pustakawan', 'admin')
// Harus dipasang SETELAH authenticate.
exports.authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Anda tidak memiliki akses ke resource ini', 403));
    }
    next();
  };
