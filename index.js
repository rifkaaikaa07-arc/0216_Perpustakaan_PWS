// Entry point aplikasi.
//  - Lokal  : npm run dev  (file ini dijalankan langsung, server mendengarkan di PORT)
//  - Vercel : file ini hanya di-import, app Express diekspor tanpa app.listen()
const express = require('express');
const cors = require('cors');
const config = require('./config/config');
const autRoutes = require('./routes/autRoutes');
const api = require('./routes/api');
const swagger = require('./docs/swagger');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) =>
  res.json({
    status: 'success',
    message: 'Perpustakaan API',
    docs: '/api-docs',
    health: '/api/health',
  })
);

app.use('/', swagger); // /api-docs dan /api-docs.json
app.use('/api/auth', autRoutes);
app.use('/api', api);

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  const { sequelize } = require('./models');

  sequelize
    .authenticate()
    .then(() => {
      console.log('Koneksi database berhasil');
      app.listen(config.port, () => {
        console.log(`Server berjalan di http://localhost:${config.port}`);
        console.log(`Swagger UI: http://localhost:${config.port}/api-docs`);
      });
    })
    .catch((err) => {
      console.error('Gagal terhubung ke database:', err.message);
      process.exit(1);
    });
}

module.exports = app;
