// Skema validasi input (Joi) untuk setiap endpoint.
const Joi = require('joi');

const phone = Joi.string().pattern(/^[0-9+\-\s]{6,20}$/).messages({
  'string.pattern.base': 'no_telepon hanya boleh berisi angka, +, -, dan spasi (6-20 karakter)',
});
const username = Joi.string().alphanum().min(3).max(30);
const password = Joi.string().min(6).max(72);
const optionalText = Joi.string().allow('', null);

// ----- Auth -----
exports.register = Joi.object({
  username: username.required(),
  password: password.required(),
});

exports.login = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
});

exports.refresh = Joi.object({ refresh_token: Joi.string().required() });

// ----- Anggota (dikelola admin) -----
exports.anggotaCreate = Joi.object({
  username: username.required(),
  password: password.required(),
});

exports.anggotaUpdate = Joi.object({ username, password }).min(1);

// ----- Distributor -----
exports.distributorCreate = Joi.object({
  nama: Joi.string().max(100).required(),
  alamat: optionalText,
  no_telepon: phone.allow('', null),
});

exports.distributorUpdate = Joi.object({
  nama: Joi.string().max(100),
  alamat: optionalText,
  no_telepon: phone.allow('', null),
}).min(1);

// ----- Pustakawan (sekaligus membuat akun login-nya) -----
exports.pustakawanCreate = Joi.object({
  username: username.required(),
  password: password.required(),
  nama: Joi.string().max(100).required(),
  nip: Joi.string().min(5).max(30).required(),
  no_telepon: phone.allow('', null),
});

exports.pustakawanUpdate = Joi.object({
  username,
  password,
  nama: Joi.string().max(100),
  nip: Joi.string().min(5).max(30),
  no_telepon: phone.allow('', null),
}).min(1);

// ----- Buku -----
exports.bukuCreate = Joi.object({
  judul: Joi.string().max(200).required(),
  penerbit: Joi.string().max(100).allow('', null),
  kategori: Joi.string().max(50).allow('', null),
  stok: Joi.number().integer().min(0).default(0),
  distributor_id: Joi.number().integer().positive().allow(null),
});

exports.bukuUpdate = Joi.object({
  judul: Joi.string().max(200),
  penerbit: Joi.string().max(100).allow('', null),
  kategori: Joi.string().max(50).allow('', null),
  stok: Joi.number().integer().min(0),
  distributor_id: Joi.number().integer().positive().allow(null),
}).min(1);

// ----- Peminjaman -----
exports.peminjamanCreate = Joi.object({
  buku_id: Joi.number().integer().positive().required(),
});
