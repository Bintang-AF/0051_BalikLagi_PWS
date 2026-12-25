const express = require('express');
const router = express.Router();
const { sequelize } = require('../models');
const authRoutes = require('./authRoutes');

router.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      status: 'success',
      message: 'BalikLagi API & Supabase PostgreSQL connected',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Database connection failed',
      error: error.message,
    });
  }
});

router.use('/auth', authRoutes);

module.exports = router;