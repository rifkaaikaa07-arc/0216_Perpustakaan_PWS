// Mengumpulkan semua model dan mendefinisikan relasi antar tabel (sesuai ERD).
const sequelize = require('../config/db');
const User = require('./user');
const Pustakawan = require('./pustakawan');
const Distributor = require('./distributor');
const Buku = require('./buku');
const Peminjaman = require('./peminjaman');
const RefreshToken = require('./refreshToken');

// Memiliki: User 1 - 1 Pustakawan (akun login milik pustakawan)
User.hasOne(Pustakawan, { foreignKey: 'user_id', as: 'pustakawan', onDelete: 'RESTRICT' });
Pustakawan.belongsTo(User, { foreignKey: 'user_id', as: 'akun' });

// Memasok: Distributor 1 - N Buku
Distributor.hasMany(Buku, { foreignKey: 'distributor_id', as: 'buku', onDelete: 'SET NULL' });
Buku.belongsTo(Distributor, { foreignKey: 'distributor_id', as: 'distributor' });

// Mengelola: Pustakawan 1 - N Buku
Pustakawan.hasMany(Buku, { foreignKey: 'pustakawan_id', as: 'buku', onDelete: 'SET NULL' });
Buku.belongsTo(Pustakawan, { foreignKey: 'pustakawan_id', as: 'pustakawan' });

// Melakukan: User 1 - N Peminjaman
User.hasMany(Peminjaman, { foreignKey: 'user_id', as: 'peminjaman', onDelete: 'RESTRICT' });
Peminjaman.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Buku 1 - N Peminjaman (satu buku bisa dipinjam berkali-kali)
Buku.hasMany(Peminjaman, { foreignKey: 'buku_id', as: 'peminjaman', onDelete: 'RESTRICT' });
Peminjaman.belongsTo(Buku, { foreignKey: 'buku_id', as: 'buku' });

// User 1 - N RefreshToken
User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refresh_tokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = { sequelize, User, Pustakawan, Distributor, Buku, Peminjaman, RefreshToken };
