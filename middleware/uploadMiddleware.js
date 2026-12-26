const multer = require('multer');
const { AppError } = require('./errorMiddleware');

const allowed = ['image/jpeg', 'image/png', 'image/webp'];

// File disimpan sementara di memori lalu diteruskan ke cloud storage
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    if (!allowed.includes(file.mimetype)) {
      return cb(new AppError('Format file harus JPG, PNG, atau WEBP', 400));
    }
    cb(null, true);
  },
});
