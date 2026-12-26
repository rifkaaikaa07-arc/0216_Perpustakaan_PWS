const { Op } = require('sequelize');
const { Buku, Distributor, Pustakawan } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess, getPagination, getMeta } = require('./helper');
const storage = require('../config/storage');

const relations = [
  { model: Distributor, as: 'distributor', attributes: ['id', 'nama'] },
  { model: Pustakawan, as: 'pustakawan', attributes: ['id', 'nama', 'nip'] },
];

// USE CASE "Lihat dan cari buku" (admin, pustakawan, anggota)
// GET /api/buku?search=&kategori=&distributor_id=&tersedia=true&page=&limit=
exports.getAll = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { search, kategori, distributor_id: distributorId, pustakawan_id: pustakawanId, tersedia } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { judul: { [Op.iLike]: `%${search}%` } },
      { penerbit: { [Op.iLike]: `%${search}%` } },
    ];
  }
  if (kategori) where.kategori = { [Op.iLike]: kategori };
  if (distributorId) where.distributor_id = distributorId;
  if (pustakawanId) where.pustakawan_id = pustakawanId;
  if (tersedia === 'true') where.stok = { [Op.gt]: 0 };

  const { rows, count } = await Buku.findAndCountAll({
    where,
    include: relations,
    order: [['judul', 'ASC']],
    limit,
    offset,
    distinct: true,
  });
  return sendSuccess(res, { data: rows, meta: getMeta(count, page, limit) });
});

// GET /api/buku/:id
exports.getById = asyncHandler(async (req, res) => {
  const buku = await Buku.findByPk(req.params.id, { include: relations });
  if (!buku) throw new AppError('Buku tidak ditemukan', 404);
  return sendSuccess(res, { data: buku });
});

// USE CASE "Kelola buku" (pustakawan)
// POST /api/buku  -> pustakawan_id otomatis diisi dari akun yang login (relasi "Mengelola")
exports.create = asyncHandler(async (req, res) => {
  const profil = await Pustakawan.findOne({ where: { user_id: req.user.id } });
  if (!profil) throw new AppError('Data pustakawan untuk akun ini tidak ditemukan', 403);

  const buku = await Buku.create({ ...req.body, pustakawan_id: profil.id });
  const result = await Buku.findByPk(buku.id, { include: relations });
  return sendSuccess(res, { status: 201, message: 'Buku berhasil dibuat', data: result });
});

// PUT /api/buku/:id
exports.update = asyncHandler(async (req, res) => {
  const buku = await Buku.findByPk(req.params.id);
  if (!buku) throw new AppError('Buku tidak ditemukan', 404);
  await buku.update(req.body);
  const result = await Buku.findByPk(buku.id, { include: relations });
  return sendSuccess(res, { message: 'Buku berhasil diperbarui', data: result });
});

// DELETE /api/buku/:id  (ditolak 409 jika buku punya riwayat peminjaman)
exports.remove = asyncHandler(async (req, res) => {
  const buku = await Buku.findByPk(req.params.id);
  if (!buku) throw new AppError('Buku tidak ditemukan', 404);
  await buku.destroy();
  await storage.removeImage(buku.cover_url);
  return sendSuccess(res, { message: 'Buku berhasil dihapus' });
});

// POST /api/buku/:id/cover  (multipart/form-data, field "cover")
exports.uploadCover = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('File gambar wajib diunggah pada field "cover"', 400);

  const buku = await Buku.findByPk(req.params.id);
  if (!buku) throw new AppError('Buku tidak ditemukan', 404);

  const url = await storage.uploadImage(req.file, 'buku');
  const oldUrl = buku.cover_url;
  await buku.update({ cover_url: url });
  await storage.removeImage(oldUrl);

  return sendSuccess(res, { message: 'Cover buku berhasil diunggah', data: buku });
});
