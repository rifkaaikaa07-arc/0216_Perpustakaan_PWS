const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { sequelize, User, Pustakawan, Buku } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess, getPagination, getMeta } = require('./helper');

// USE CASE "Kelola pustakawan" (admin).
// Pustakawan = data pegawai + akun login (role "pustakawan"), dihubungkan relasi "Memiliki" 1 - 1.

const akun = { model: User, as: 'akun', attributes: ['id', 'username', 'role'] };

// GET /api/pustakawan?search=&page=&limit=
exports.getAll = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};
  if (req.query.search) {
    where[Op.or] = [
      { nama: { [Op.iLike]: `%${req.query.search}%` } },
      { nip: { [Op.iLike]: `%${req.query.search}%` } },
    ];
  }

  const { rows, count } = await Pustakawan.findAndCountAll({
    where,
    include: [akun],
    order: [['nama', 'ASC']],
    limit,
    offset,
  });
  return sendSuccess(res, { data: rows, meta: getMeta(count, page, limit) });
});

// GET /api/pustakawan/:id  (beserta buku yang dikelola)
exports.getById = asyncHandler(async (req, res) => {
  const pustakawan = await Pustakawan.findByPk(req.params.id, {
    include: [akun, { model: Buku, as: 'buku', attributes: ['id', 'judul', 'kategori', 'stok'] }],
  });
  if (!pustakawan) throw new AppError('Pustakawan tidak ditemukan', 404);
  return sendSuccess(res, { data: pustakawan });
});

// POST /api/pustakawan  -> membuat akun (users) dan data pegawai (pustakawan) dalam satu transaksi
exports.create = asyncHandler(async (req, res) => {
  const { username, password, nama, nip, no_telepon: noTelepon } = req.body;

  const pustakawan = await sequelize.transaction(async (t) => {
    const user = await User.create(
      { username, password: await bcrypt.hash(password, 10), role: 'pustakawan' },
      { transaction: t }
    );
    return Pustakawan.create({ user_id: user.id, nama, nip, no_telepon: noTelepon }, { transaction: t });
  });

  const result = await Pustakawan.findByPk(pustakawan.id, { include: [akun] });
  return sendSuccess(res, { status: 201, message: 'Pustakawan berhasil dibuat', data: result });
});

// PUT /api/pustakawan/:id  (data pegawai dan/atau username/password akun)
exports.update = asyncHandler(async (req, res) => {
  const pustakawan = await Pustakawan.findByPk(req.params.id);
  if (!pustakawan) throw new AppError('Pustakawan tidak ditemukan', 404);

  const { username, password, ...dataPegawai } = req.body;

  await sequelize.transaction(async (t) => {
    await pustakawan.update(dataPegawai, { transaction: t });

    const dataAkun = {};
    if (username) dataAkun.username = username;
    if (password) dataAkun.password = await bcrypt.hash(password, 10);
    if (Object.keys(dataAkun).length > 0) {
      await User.update(dataAkun, { where: { id: pustakawan.user_id }, transaction: t });
    }
  });

  const result = await Pustakawan.findByPk(pustakawan.id, { include: [akun] });
  return sendSuccess(res, { message: 'Pustakawan berhasil diperbarui', data: result });
});

// DELETE /api/pustakawan/:id  -> menghapus data pegawai beserta akun login-nya
// Buku yang pernah dikelola tidak ikut terhapus (pustakawan_id menjadi NULL).
exports.remove = asyncHandler(async (req, res) => {
  const pustakawan = await Pustakawan.findByPk(req.params.id);
  if (!pustakawan) throw new AppError('Pustakawan tidak ditemukan', 404);

  await sequelize.transaction(async (t) => {
    await pustakawan.destroy({ transaction: t });
    await User.destroy({ where: { id: pustakawan.user_id }, transaction: t });
  });
  return sendSuccess(res, { message: 'Pustakawan berhasil dihapus' });
});
