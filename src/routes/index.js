const express = require('express');
const router = express.Router();
const { sequelize } = require('../models');
const authRoutes = require('./authRoutes');
const storeRoutes = require('./storeRoutes');
const rewardRoutes = require('./rewardRoutes');
const memberCardRoutes = require('./memberCardRoutes');
const transactionRoutes = require('./transactionRoutes');
const redemptionRoutes = require('./redemptionRoutes');
const chatRoutes = require('./chatRoutes');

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
router.use('/stores', storeRoutes);
router.use('/rewards', rewardRoutes);
router.use('/member-cards', memberCardRoutes);
router.use('/transactions', transactionRoutes);
router.use('/redemptions', redemptionRoutes);
router.use('/chat', chatRoutes);

module.exports = router;