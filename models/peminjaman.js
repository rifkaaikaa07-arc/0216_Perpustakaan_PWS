const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const { peminjaman: aturan } = require('../config/config');

const SEHARI = 24 * 60 * 60 * 1000;

// Entitas PEMINJAMAN (Id_Peminjaman, Tgl_Pinjam, Tgl_Kembali, Denda, Status)
// + foreign key user_id (relasi Melakukan) dan buku_id
// Status: dipinjam -> menunggu_konfirmasi (anggota mengembalikan) -> dikembalikan (pustakawan konfirmasi)
const Peminjaman = sequelize.define(
  'Peminjaman',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    tgl_pinjam: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    tgl_kembali: { type: DataTypes.DATE },
    denda: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
    status: {
      type: DataTypes.ENUM('dipinjam', 'menunggu_konfirmasi', 'dikembalikan'),
      allowNull: false,
      defaultValue: 'dipinjam',
    },
  },
  { tableName: 'peminjaman', underscored: true }
);

// Batas pengembalian = tanggal pinjam + masa pinjam (default 7 hari)
Peminjaman.prototype.getTglJatuhTempo = function getTglJatuhTempo() {
  return new Date(new Date(this.tgl_pinjam).getTime() + aturan.masaPinjamHari * SEHARI);
};

// Hitung denda: jumlah hari terlambat (dibulatkan ke atas) x denda per hari
Peminjaman.prototype.hitungDenda = function hitungDenda(acuan = new Date()) {
  const hariTerlambat = Math.ceil((new Date(acuan) - this.getTglJatuhTempo()) / SEHARI);
  return hariTerlambat > 0 ? hariTerlambat * aturan.dendaPerHari : 0;
};

// JSON ditambah tgl_jatuh_tempo dan denda_saat_ini (denda final jika sudah dikembalikan)
Peminjaman.prototype.toJSON = function toJSON() {
  const values = { ...this.get() };
  values.tgl_jatuh_tempo = this.getTglJatuhTempo();
  values.denda_saat_ini =
    this.status === 'dikembalikan' ? this.denda : this.hitungDenda(this.tgl_kembali || new Date());
  return values;
};

module.exports = Peminjaman;
