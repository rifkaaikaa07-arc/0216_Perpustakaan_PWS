const { Op, fn, col } = require('sequelize');
const { sequelize, Peminjaman, Buku, User } = require('../models');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendSuccess, getPagination, getMeta } = require('./helper');

// Mengubah "2026-12-31" menjadi Date; null jika tidak diisi, error 400 jika formatnya salah
const parseTanggal = (value, nama, akhirHari = false) => {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new AppError(`Parameter ${nama} harus berformat YYYY-MM-DD`, 400);
  }
  return new Date(`${value}T${akhirHari ? '23:59:59.999' : '00:00:00.000'}Z`);
};

// USE CASE "Lihat laporan peminjaman" (admin)
// GET /api/laporan/peminjaman?dari=YYYY-MM-DD&sampai=YYYY-MM-DD&page=&limit=
exports.peminjaman = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const dari = parseTanggal(req.query.dari, 'dari');
  const sampai = parseTanggal(req.query.sampai, 'sampai', true);

  const where = {};
  if (dari || sampai) {
    where.tgl_pinjam = {};
    if (dari) where.tgl_pinjam[Op.gte] = dari;
    if (sampai) where.tgl_pinjam[Op.lte] = sampai;
  }

  // 1) Jumlah peminjaman per status
  const perStatus = await Peminjaman.findAll({
    where,
    attributes: ['status', [fn('COUNT', col('id')), 'jumlah']],
    group: ['status'],
    raw: true,
  });
  const ringkasan = { total_peminjaman: 0, dipinjam: 0, menunggu_konfirmasi: 0, dikembalikan: 0 };
  perStatus.forEach((baris) => {
    ringkasan[baris.status] = Number(baris.jumlah);
    ringkasan.total_peminjaman += Number(baris.jumlah);
  });

  // 2) Total denda yang sudah dikonfirmasi
  const totalDenda = await Peminjaman.findOne({
    where,
    attributes: [[fn('COALESCE', fn('SUM', col('denda')), 0), 'total']],
    raw: true,
  });
  ringkasan.total_denda = Number(totalDenda.total);

  // 3) Lima buku paling sering dipinjam
  const kondisi = [];
  const replacements = {};
  if (dari) { kondisi.push('p.tgl_pinjam >= :dari'); replacements.dari = dari; }
  if (sampai) { kondisi.push('p.tgl_pinjam <= :sampai'); replacements.sampai = sampai; }
  const [bukuTerpopuler] = await sequelize.query(
    `SELECT b.id AS buku_id, b.judul, COUNT(p.id)::int AS jumlah
       FROM peminjaman p
       JOIN buku b ON b.id = p.buku_id
       ${kondisi.length ? `WHERE ${kondisi.join(' AND ')}` : ''}
      GROUP BY b.id, b.judul
      ORDER BY jumlah DESC, b.judul ASC
      LIMIT 5`,
    { replacements }
  );

  // 4) Daftar peminjaman (berpaginasi)
  const { rows, count } = await Peminjaman.findAndCountAll({
    where,
    include: [
      { model: User, as: 'user', attributes: ['id', 'username'] },
      { model: Buku, as: 'buku', attributes: ['id', 'judul'] },
    ],
    order: [['id', 'DESC']],
    limit,
    offset,
  });

  return sendSuccess(res, {
    data: { ringkasan, buku_terpopuler: bukuTerpopuler, peminjaman: rows },
    meta: getMeta(count, page, limit),
  });
});
