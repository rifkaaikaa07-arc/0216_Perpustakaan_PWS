const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Menyimpan refresh token (dalam bentuk hash) agar bisa dicabut saat logout
const RefreshToken = sequelize.define(
  'RefreshToken',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    expires_at: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: 'refresh_tokens', underscored: true }
);

module.exports = RefreshToken;
