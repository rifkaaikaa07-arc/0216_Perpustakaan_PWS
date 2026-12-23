const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Entitas BUKU (Id_Buku, Judul, Penerbit, Kategori, Stok)
// + foreign key distributor_id (relasi Memasok) dan pustakawan_id (relasi Mengelola)
const Buku = sequelize.define(
  'Buku',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    judul: { type: DataTypes.STRING(200), allowNull: false },
    penerbit: { type: DataTypes.STRING(100) },
    kategori: { type: DataTypes.STRING(50) },
    stok: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
    cover_url: { type: DataTypes.TEXT }, // diisi lewat endpoint upload (opsional)
  },
  { tableName: 'buku', underscored: true }
);

module.exports = Buku;
