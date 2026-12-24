// Fungsi bantu yang dipakai bersama oleh semua controller

// Format response JSON yang seragam
const sendSuccess = (res, { data = null, message = 'Berhasil', status = 200, meta } = {}) =>
  res.status(status).json({
    status: 'success',
    message,
    ...(meta ? { meta } : {}),
    data,
  });

// ?page=1&limit=10  ->  { page, limit, offset }
const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, offset: (page - 1) * limit };
};

const getMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  total_pages: Math.ceil(total / limit) || 1,
});

module.exports = { sendSuccess, getPagination, getMeta };
