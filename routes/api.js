// Seluruh route resource, dipasang di /api
// Pola tiap route: authenticate (siapa kamu?) -> authorize (boleh?) -> validate (data benar?) -> controller
const router = require('express').Router();

const anggota = require('../controllers/anggotaController');
const distributor = require('../controllers/distributorController');
const pustakawan = require('../controllers/pustakawanController');
const buku = require('../controllers/bukuController');
const peminjaman = require('../controllers/peminjamanController');
const laporan = require('../controllers/laporanController');

const { authenticate } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate, validateIdParam } = require('../middleware/validateMiddleware');
const upload = require('../middleware/uploadMiddleware');
const schemas = require('../middleware/validators');

router.param('id', validateIdParam); // semua parameter :id harus angka positif

router.get('/health', (req, res) => res.json({ status: 'success', message: 'API berjalan' }));

// Semua endpoint di bawah ini wajib login
router.use(authenticate);

// ---------- Kelola anggota (admin) ----------
router.get('/anggota', authorize('admin'), anggota.getAll);
router.get('/anggota/:id', authorize('admin'), anggota.getById);
router.post('/anggota', authorize('admin'), validate(schemas.anggotaCreate), anggota.create);
router.put('/anggota/:id', authorize('admin'), validate(schemas.anggotaUpdate), anggota.update);
router.delete('/anggota/:id', authorize('admin'), anggota.remove);

// ---------- Kelola distributor (admin menulis, pustakawan boleh melihat) ----------
router.get('/distributor', authorize('admin', 'pustakawan'), distributor.getAll);
router.get('/distributor/:id', authorize('admin', 'pustakawan'), distributor.getById);
router.post('/distributor', authorize('admin'), validate(schemas.distributorCreate), distributor.create);
router.put('/distributor/:id', authorize('admin'), validate(schemas.distributorUpdate), distributor.update);
router.delete('/distributor/:id', authorize('admin'), distributor.remove);

// ---------- Kelola pustakawan (admin) ----------
router.get('/pustakawan', authorize('admin'), pustakawan.getAll);
router.get('/pustakawan/:id', authorize('admin'), pustakawan.getById);
router.post('/pustakawan', authorize('admin'), validate(schemas.pustakawanCreate), pustakawan.create);
router.put('/pustakawan/:id', authorize('admin'), validate(schemas.pustakawanUpdate), pustakawan.update);
router.delete('/pustakawan/:id', authorize('admin'), pustakawan.remove);

// ---------- Buku: lihat dan cari (semua role), kelola (pustakawan) ----------
router.get('/buku', buku.getAll);
router.get('/buku/:id', buku.getById);
router.post('/buku', authorize('pustakawan'), validate(schemas.bukuCreate), buku.create);
router.put('/buku/:id', authorize('pustakawan'), validate(schemas.bukuUpdate), buku.update);
router.delete('/buku/:id', authorize('pustakawan'), buku.remove);
router.post('/buku/:id/cover', authorize('pustakawan'), upload.single('cover'), buku.uploadCover);

// ---------- Peminjaman ----------
router.get('/peminjaman', peminjaman.getAll); // riwayat (anggota: miliknya; lainnya: semua)
router.get('/peminjaman/denda', authorize('anggota'), peminjaman.getDenda); // lihat denda (harus sebelum /:id)
router.get('/peminjaman/:id', peminjaman.getById);
router.post('/peminjaman', authorize('anggota'), validate(schemas.peminjamanCreate), peminjaman.create); // pinjam buku
router.put('/peminjaman/:id/kembalikan', authorize('anggota'), peminjaman.kembalikan); // kembalikan buku
router.put('/peminjaman/:id/konfirmasi', authorize('pustakawan'), peminjaman.konfirmasi); // konfirmasi pengembalian
router.delete('/peminjaman/:id', authorize('admin'), peminjaman.remove);

// ---------- Laporan peminjaman (admin) ----------
router.get('/laporan/peminjaman', authorize('admin'), laporan.peminjaman);

module.exports = router;
