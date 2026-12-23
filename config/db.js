// Koneksi ke PostgreSQL memakai Sequelize.
const { Sequelize } = require('sequelize');
const pg = require('pg'); // diberikan eksplisit agar ikut ter-bundle di Vercel
const config = require('./config');

const options = {
  dialect: 'postgres',
  dialectModule: pg,
  logging: false,
  dialectOptions: config.db.ssl ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  // Serverless (Vercel): tiap instance membuka koneksi sendiri, jadi pool dibuat kecil
  pool: { max: config.env === 'production' ? 2 : 5, min: 0, acquire: 30000, idle: 10000 },
};

const sequelize = config.db.url
  ? new Sequelize(config.db.url, options)
  : new Sequelize(config.db.name, config.db.user, config.db.password, {
      ...options,
      host: config.db.host,
      port: config.db.port,
    });

module.exports = sequelize;
