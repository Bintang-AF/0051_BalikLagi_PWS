require('dotenv').config();
const { sequelize } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log('Semua 7 tabel BalikLagi berhasil disinkronkan ke Supabase!');
    process.exit(0);
  } catch (error) {
    console.error('Gagal sync database:', error);
    process.exit(1);
  }
})();
