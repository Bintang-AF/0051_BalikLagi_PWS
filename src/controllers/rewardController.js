const { Op } = require('sequelize');
const { Reward, UmkmStore } = require('../models');

exports.createReward = async (req, res) => {
  try {
    const { store_id, title, description, points_required, stock, is_active } = req.body;
    if (!store_id || !title || points_required === undefined || stock === undefined) {
      return res.status(400).json({
        status: 'error',
        message: 'store_id, title, points_required, dan stock wajib diisi',
      });
    }
    if (Number(points_required) <= 0 || Number(stock) < 0) {
      return res.status(400).json({
        status: 'error',
        message: 'points_required harus > 0 dan stock tidak boleh negatif',
      });
    }

    const store = await UmkmStore.findByPk(store_id);
    if (!store) return res.status(404).json({ status: 'error', message: 'Toko tidak ditemukan' });
    if (String(store.owner_id) !== String(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }

    const reward = await Reward.create({
      store_id,
      title,
      description: description || null,
      points_required: Number(points_required),
      stock: Number(stock),
      is_active: is_active !== undefined ? Boolean(is_active) : true,
    });
    return res.status(201).json({ status: 'success', message: 'Reward berhasil ditambahkan', data: reward });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getRewards = async (req, res) => {
  try {
    const { store_id, search, is_active } = req.query;
    const where = {};

    if (store_id) where.store_id = store_id;
    if (search) where.title = { [Op.iLike]: `%${search}%` };
    if (is_active !== undefined) where.is_active = is_active === 'true';

    const rewards = await Reward.findAll({
      where,
      include: [{ model: UmkmStore, as: 'store', attributes: ['id', 'name', 'category'] }],
      order: [['created_at', 'DESC']],
    });
    return res.status(200).json({ status: 'success', count: rewards.length, data: rewards });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getRewardById = async (req, res) => {
  try {
    const reward = await Reward.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store', attributes: ['id', 'name', 'category'] }],
    });
    if (!reward) return res.status(404).json({ status: 'error', message: 'Reward tidak ditemukan' });
    return res.status(200).json({ status: 'success', data: reward });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateReward = async (req, res) => {
  try {
    const reward = await Reward.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store' }],
    });
    if (!reward) return res.status(404).json({ status: 'error', message: 'Reward tidak ditemukan' });
    if (String(reward.store.owner_id) !== String(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko dari reward ini' });
    }

    const { title, description, points_required, stock, is_active } = req.body;
    if (points_required !== undefined && Number(points_required) <= 0) {
      return res.status(400).json({ status: 'error', message: 'points_required harus > 0' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ status: 'error', message: 'stock tidak boleh negatif' });
    }

    await reward.update({
      title: title ?? reward.title,
      description: description !== undefined ? description : reward.description,
      points_required: points_required !== undefined ? Number(points_required) : reward.points_required,
      stock: stock !== undefined ? Number(stock) : reward.stock,
      is_active: is_active !== undefined ? Boolean(is_active) : reward.is_active,
    });
    return res.status(200).json({ status: 'success', message: 'Reward berhasil diperbarui', data: reward });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteReward = async (req, res) => {
  try {
    const reward = await Reward.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store' }],
    });
    if (!reward) return res.status(404).json({ status: 'error', message: 'Reward tidak ditemukan' });
    if (String(reward.store.owner_id) !== String(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko dari reward ini' });
    }

    await reward.destroy();
    return res.status(200).json({ status: 'success', message: 'Reward berhasil dihapus' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};