// Route autentikasi, dipasang di /api/auth
const router = require('express').Router();
const auth = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const schemas = require('../middleware/validators');

router.post('/register', validate(schemas.register), auth.register); // Register (anggota)
router.post('/login', validate(schemas.login), auth.login); // Login (semua role)
router.post('/refresh', validate(schemas.refresh), auth.refresh); // Perbarui token
router.post('/logout', validate(schemas.refresh), auth.logout); // Logout
router.get('/me', authenticate, auth.me); // Profil akun yang login

module.exports = router;
