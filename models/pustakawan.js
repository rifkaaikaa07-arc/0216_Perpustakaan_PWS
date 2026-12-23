const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Entitas PUSTAKAWAN (Id_Pustakawan, Nama, NIP, No_Telepon)
// user_id (foreign key, unik) = akun login milik pustakawan -> relasi "Memiliki" (User 1 - 1 Pustakawan)
const Pustakawan = sequelize.define(
  'Pustakawan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(100), allowNull: false },
    nip: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    no_telepon: { type: DataTypes.STRING(20) },
  },
  { tableName: 'pustakawan', underscored: true }
);

module.exports = Pustakawan;
