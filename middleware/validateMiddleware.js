const { AppError } = require('./errorMiddleware');

// Validasi input dengan skema Joi. Contoh: validate(schemas.login)
exports.validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true, // field yang tidak dikenal dibuang
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      return next(new AppError('Validasi gagal', 400, details));
    }

    req[source] = value;
    next();
  };

// Memastikan parameter :id berupa bilangan bulat positif
exports.validateIdParam = (req, res, next, value) => {
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    return next(new AppError('Parameter id harus berupa angka positif', 400));
  }
  next();
};
