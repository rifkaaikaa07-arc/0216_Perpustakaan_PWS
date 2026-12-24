// Error handling: AppError, asyncHandler, notFound, dan errorHandler global

// Error yang sengaja dilempar aplikasi (punya status code HTTP)
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

// Membungkus controller async agar error otomatis diteruskan ke errorHandler
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const notFound = (req, res, next) => {
  next(new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`, 404));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Terjadi kesalahan pada server';
  let details = err.details || null;

  switch (err.name) {
    case 'SequelizeUniqueConstraintError':
      statusCode = 409;
      message = `Data sudah digunakan: ${err.errors.map((e) => e.path).join(', ')}`;
      break;
    case 'SequelizeForeignKeyConstraintError':
      statusCode = 409;
      message =
        'Operasi ditolak karena relasi data (data referensi tidak ditemukan atau data masih digunakan data lain)';
      break;
    case 'SequelizeValidationError':
      statusCode = 400;
      message = 'Validasi gagal';
      details = err.errors.map((e) => ({ field: e.path, message: e.message }));
      break;
    case 'TokenExpiredError':
      statusCode = 401;
      message = 'Token sudah kedaluwarsa';
      break;
    case 'JsonWebTokenError':
    case 'NotBeforeError':
      statusCode = 401;
      message = 'Token tidak valid';
      break;
    case 'MulterError':
      statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      message = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 2 MB' : err.message;
      break;
    default:
  }

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Format JSON pada request body tidak valid';
  }

  // Error tak terduga: jangan bocorkan detail ke client saat production
  if (statusCode >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Terjadi kesalahan pada server';
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(details ? { errors: details } : {}),
  });
};

module.exports = { AppError, asyncHandler, notFound, errorHandler };
