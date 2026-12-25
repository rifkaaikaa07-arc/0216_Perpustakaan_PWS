const { Op } = require('sequelize');
const { Distributor, Buku } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess, getPagination, getMeta } = require('./helper');

// USE CASE "Kelola distributor" (admin menulis, pustakawan boleh melihat untuk memilih distributor buku)

// GET /api/distributor?search=&page=&limit=
exports.getAll = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};
  if (req.query.search) where.nama = { [Op.iLike]: `%${req.query.search}%` };

  const { rows, count } = await Distributor.findAndCountAll({
    where,
    order: [['nama', 'ASC']],
    limit,
    offset,
  });
  return sendSuccess(res, { data: rows, meta: getMeta(count, page, limit) });
});

// GET /api/distributor/:id  (beserta daftar buku yang dipasok)
exports.getById = asyncHandler(async (req, res) => {
  const distributor = await Distributor.findByPk(req.params.id, {
    include: [{ model: Buku, as: 'buku', attributes: ['id', 'judul', 'kategori', 'stok'] }],
  });
  if (!distributor) throw new AppError('Distributor tidak ditemukan', 404);
  return sendSuccess(res, { data: distributor });
});

// POST /api/distributor
exports.create = asyncHandler(async (req, res) => {
  const distributor = await Distributor.create(req.body);
  return sendSuccess(res, { status: 201, message: 'Distributor berhasil dibuat', data: distributor });
});

// PUT /api/distributor/:id
exports.update = asyncHandler(async (req, res) => {
  const distributor = await Distributor.findByPk(req.params.id);
  if (!distributor) throw new AppError('Distributor tidak ditemukan', 404);
  await distributor.update(req.body);
  return sendSuccess(res, { message: 'Distributor berhasil diperbarui', data: distributor });
});

// DELETE /api/distributor/:id  (buku terkait tidak ikut terhapus, distributor_id menjadi NULL)
exports.remove = asyncHandler(async (req, res) => {
  const distributor = await Distributor.findByPk(req.params.id);
  if (!distributor) throw new AppError('Distributor tidak ditemukan', 404);
  await distributor.destroy();
  return sendSuccess(res, { message: 'Distributor berhasil dihapus' });
});
