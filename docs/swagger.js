// Menyajikan dokumentasi Swagger UI di /api-docs berdasarkan file openapi.json
const router = require('express').Router();
const openapi = require('./openapi.json');

// Spesifikasi OpenAPI dalam bentuk JSON
router.get('/api-docs.json', (req, res) => res.json(openapi));

// Swagger UI dimuat dari CDN agar berfungsi di Vercel (tanpa file statis dari node_modules)
router.get('/api-docs', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Perpustakaan API - Swagger UI</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/api-docs.json',
        dom_id: '#swagger-ui',
        persistAuthorization: true,
      });
    };
  </script>
</body>
</html>`);
});

module.exports = router;
