const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Entitas DISTRIBUTOR (Id_Distributor, Nama, Alamat, No_Telepon)
const Distributor = sequelize.define(
  'Distributor',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(100), allowNull: false },
    alamat: { type: DataTypes.TEXT },
    no_telepon: { type: DataTypes.STRING(20) },
  },
  { tableName: 'distributor', underscored: true }
);

module.exports = Distributor;
