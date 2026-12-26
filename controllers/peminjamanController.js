const { sequelize, Peminjaman, Buku, User } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess, getPagination, getMeta } = require('./helper');

const relations = [
  { model: User, as: 'user', attributes: ['id', 'username'] },
  { model: Buku, as: 'buku', attributes: ['id', 'judul', 'kategori'] },
];

// Anggota hanya boleh mengakses peminjamannya sendiri. Admin dan pustakawan boleh semuanya.
const assertCanAccess = (peminjaman, user) => {
  if (user.role === 'anggota' && peminjaman.user_id !== user.id) {
    throw new AppError('Anda tidak memiliki akses ke data peminjaman ini', 403);
  }
};

// USE CASE "Lihat riwayat peminjaman" (anggota: miliknya sendiri; pustakawan/admin: semua)
// GET /api/peminjaman?status=&user_id=&buku_id=&page=&limit=
exports.getAll = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};
  if (req.query.status) where.status = req.query.status;
  if (req.query.buku_id) where.buku_id = req.query.buku_id;

  if (req.user.role === 'anggota') {
    where.user_id = req.user.id;
  } else if (req.query.user_id) {
    where.user_id = req.query.user_id;
  }

  const { rows, count } = await Peminjaman.findAndCountAll({
    where,
    include: relations,
    order: [['id', 'DESC']],
    limit,
    offset,
  });
  return sendSuccess(res, { data: rows, meta: getMeta(count, page, limit) });
});

// USE CASE "Lihat denda" (anggota)  ->  GET /api/peminjaman/denda
// Menampilkan peminjaman milik sendiri yang kena denda (termasuk yang masih berjalan) + total denda.
exports.getDenda = asyncHandler(async (req, res) => {
  const semua = await Peminjaman.findAll({
    where: { user_id: req.user.id },
    include: relations,
    order: [['id', 'DESC']],
  });

  const kenaDenda = semua.filter((p) => p.toJSON().denda_saat_ini > 0);
  const totalDenda = kenaDenda.reduce((jumlah, p) => jumlah + p.toJSON().denda_saat_ini, 0);

  return sendSuccess(res, { data: { total_denda: totalDenda, peminjaman: kenaDenda } });
});

// GET /api/peminjaman/:id
exports.getById = asyncHandler(async (req, res) => {
  const peminjaman = await Peminjaman.findByPk(req.params.id, { include: relations });
  if (!peminjaman) throw new AppError('Data peminjaman tidak ditemukan', 404);
  assertCanAccess(peminjaman, req.user);
  return sendSuccess(res, { data: peminjaman });
});

// USE CASE "Pinjam buku" (anggota) -> include "Cek stok buku"
// POST /api/peminjaman  { buku_id }
exports.create = asyncHandler(async (req, res) => {
  const { buku_id: bukuId } = req.body;
  const userId = req.user.id;

  // Transaksi: cek stok, kurangi stok, dan catat peminjaman harus berhasil bersamaan.
  // lock UPDATE mencegah dua orang meminjam buku terakhir secara bersamaan.
  const created = await sequelize.transaction(async (t) => {
    const buku = await Buku.findByPk(bukuId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!buku) throw new AppError('Buku tidak ditemukan', 404);
    if (buku.stok < 1) throw new AppError('Stok buku sedang habis', 409); // Cek stok buku

    const masihDipinjam = await Peminjaman.findOne({
      where: { user_id: userId, buku_id: bukuId, status: ['dipinjam', 'menunggu_konfirmasi'] },
      transaction: t,
    });
    if (masihDipinjam) throw new AppError('Anda masih meminjam buku ini', 409);

    await buku.decrement('stok', { transaction: t });
    return Peminjaman.create(
      { user_id: userId, buku_id: bukuId, tgl_pinjam: new Date(), status: 'dipinjam' },
      { transaction: t }
    );
  });

  const result = await Peminjaman.findByPk(created.id, { include: relations });
  return sendSuccess(res, { status: 201, message: 'Peminjaman berhasil dicatat', data: result });
});

// USE CASE "Kembalikan buku" (anggota)  ->  PUT /api/peminjaman/:id/kembalikan
// Anggota mengajukan pengembalian. Status menjadi "menunggu_konfirmasi" dan tanggal kembali dicatat.
exports.kembalikan = asyncHandler(async (req, res) => {
  const peminjaman = await Peminjaman.findByPk(req.params.id);
  if (!peminjaman) throw new AppError('Data peminjaman tidak ditemukan', 404);
  assertCanAccess(peminjaman, req.user);
  if (peminjaman.status !== 'dipinjam') {
    throw new AppError('Buku ini sudah diajukan atau sudah dikembalikan', 409);
  }

  await peminjaman.update({ status: 'menunggu_konfirmasi', tgl_kembali: new Date() });
  const result = await Peminjaman.findByPk(peminjaman.id, { include: relations });
  return sendSuccess(res, {
    message: 'Pengembalian diajukan, menunggu konfirmasi pustakawan',
    data: result,
  });
});

// USE CASE "Konfirmasi pengembalian" (pustakawan) -> include "Hitung denda"
// PUT /api/peminjaman/:id/konfirmasi
exports.konfirmasi = asyncHandler(async (req, res) => {
  await sequelize.transaction(async (t) => {
    const peminjaman = await Peminjaman.findByPk(req.params.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!peminjaman) throw new AppError('Data peminjaman tidak ditemukan', 404);
    if (peminjaman.status === 'dikembalikan') throw new AppError('Buku sudah dikonfirmasi dikembalikan', 409);

    // Jika anggota belum mengajukan, tanggal kembali = saat pustakawan mengonfirmasi
    const tglKembali = peminjaman.tgl_kembali || new Date();
    const denda = peminjaman.hitungDenda(tglKembali); // Hitung denda

    await peminjaman.update({ status: 'dikembalikan', tgl_kembali: tglKembali, denda }, { transaction: t });
    await Buku.increment('stok', { by: 1, where: { id: peminjaman.buku_id }, transaction: t });
  });

  const result = await Peminjaman.findByPk(req.params.id, { include: relations });
  return sendSuccess(res, { message: 'Pengembalian dikonfirmasi', data: result });
});

// DELETE /api/peminjaman/:id  (admin, hanya untuk peminjaman yang sudah selesai)
exports.remove = asyncHandler(async (req, res) => {
  const peminjaman = await Peminjaman.findByPk(req.params.id);
  if (!peminjaman) throw new AppError('Data peminjaman tidak ditemukan', 404);
  if (peminjaman.status !== 'dikembalikan') {
    throw new AppError('Peminjaman yang belum selesai tidak dapat dihapus', 409);
  }
  await peminjaman.destroy();
  return sendSuccess(res, { message: 'Data peminjaman berhasil dihapus' });
});
