const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess, getPagination, getMeta } = require('./helper');

// USE CASE "Kelola anggota" (admin). Anggota = User dengan role "anggota".

// GET /api/anggota?search=&page=&limit=
exports.getAll = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = { role: 'anggota' };
  if (req.query.search) where.username = { [Op.iLike]: `%${req.query.search}%` };

  const { rows, count } = await User.findAndCountAll({
    where,
    order: [['id', 'ASC']],
    limit,
    offset,
  });
  return sendSuccess(res, { data: rows, meta: getMeta(count, page, limit) });
});

const findAnggota = async (id) => {
  const anggota = await User.findOne({ where: { id, role: 'anggota' } });
  if (!anggota) throw new AppError('Anggota tidak ditemukan', 404);
  return anggota;
};

// GET /api/anggota/:id
exports.getById = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: await findAnggota(req.params.id) });
});

// POST /api/anggota
exports.create = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const anggota = await User.create({
    username,
    password: await bcrypt.hash(password, 10),
    role: 'anggota',
  });
  return sendSuccess(res, { status: 201, message: 'Anggota berhasil dibuat', data: anggota });
});

// PUT /api/anggota/:id
exports.update = asyncHandler(async (req, res) => {
  const anggota = await findAnggota(req.params.id);
  const data = { ...req.body };
  if (data.password) data.password = await bcrypt.hash(data.password, 10);
  await anggota.update(data);
  return sendSuccess(res, { message: 'Anggota berhasil diperbarui', data: anggota });
});

// DELETE /api/anggota/:id  (ditolak 409 bila anggota masih punya riwayat peminjaman)
exports.remove = asyncHandler(async (req, res) => {
  const anggota = await findAnggota(req.params.id);
  await anggota.destroy();
  return sendSuccess(res, { message: 'Anggota berhasil dihapus' });
});
