const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Entitas USER (Id_User, Username, Password, Role)
// Role: admin, pustakawan, anggota
const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(100), allowNull: false },
    role: {
      type: DataTypes.ENUM('admin', 'pustakawan', 'anggota'),
      allowNull: false,
      defaultValue: 'anggota',
    },
  },
  {
    tableName: 'users',
    underscored: true,
    // password tidak ikut terambil kecuali memakai scope "withPassword" (saat login)
    defaultScope: { attributes: { exclude: ['password'] } },
    scopes: { withPassword: {} },
  }
);

// Jaga-jaga: hash password tidak pernah ikut keluar dalam JSON
User.prototype.toJSON = function toJSON() {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

module.exports = User;
