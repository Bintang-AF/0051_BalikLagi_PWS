const { Op } = require('sequelize');
const { UmkmStore, Reward, User } = require('../models');

exports.createStore = async (req, res) => {
  try {
    const { name, category, address, description, min_spend_amount, points_per_spend } = req.body;
    if (!name || !category || !address) {
      return res.status(400).json({ status: 'error', message: 'name, category, dan address wajib diisi' });
    }
    const minSpend = min_spend_amount !== undefined ? Number(min_spend_amount) : 10000;
    const pointsPer = points_per_spend !== undefined ? Number(points_per_spend) : 10;
    if (minSpend <= 0 || pointsPer <= 0) {
      return res.status(400).json({ status: 'error', message: 'min_spend_amount dan points_per_spend harus > 0' });
    }

    const store = await UmkmStore.create({
      owner_id: req.user.id,
      name,
      category,
      address,
      description: description || null,
      min_spend_amount: minSpend,
      points_per_spend: pointsPer,
    });
    return res.status(201).json({ status: 'success', message: 'Toko UMKM berhasil ditambahkan', data: store });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getStores = async (req, res) => {
  try {
    const { search, category, mine } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { category: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (category) {
      where.category = { [Op.iLike]: `%${category}%` };
    }
    if (mine === 'true' && req.user.role === 'ADMIN_UMKM') {
      where.owner_id = req.user.id;
    }

    const stores = await UmkmStore.findAll({
      where,
      include: [{ model: User, as: 'owner', attributes: ['id', 'full_name', 'phone_number'] }],
      order: [['created_at', 'DESC']],
    });
    return res.status(200).json({ status: 'success', count: stores.length, data: stores });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getStoreById = async (req, res) => {
  try {
    const store = await UmkmStore.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'full_name', 'phone_number'] },
        { model: Reward, as: 'rewards' },
      ],
    });
    if (!store) return res.status(404).json({ status: 'error', message: 'Toko tidak ditemukan' });
    return res.status(200).json({ status: 'success', data: store });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateStore = async (req, res) => {
  try {
    const store = await UmkmStore.findByPk(req.params.id);
    if (!store) return res.status(404).json({ status: 'error', message: 'Toko tidak ditemukan' });
    if (String(store.owner_id) !== String(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Anda hanya dapat mengubah toko milik sendiri' });
    }

    const { name, category, address, description, min_spend_amount, points_per_spend } = req.body;
    if (min_spend_amount !== undefined && Number(min_spend_amount) <= 0) {
      return res.status(400).json({ status: 'error', message: 'min_spend_amount harus > 0' });
    }
    if (points_per_spend !== undefined && Number(points_per_spend) <= 0) {
      return res.status(400).json({ status: 'error', message: 'points_per_spend harus > 0' });
    }

    await store.update({
      name: name ?? store.name,
      category: category ?? store.category,
      address: address ?? store.address,
      description: description !== undefined ? description : store.description,
      min_spend_amount: min_spend_amount !== undefined ? Number(min_spend_amount) : store.min_spend_amount,
      points_per_spend: points_per_spend !== undefined ? Number(points_per_spend) : store.points_per_spend,
    });
    return res.status(200).json({ status: 'success', message: 'Toko berhasil diperbarui', data: store });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteStore = async (req, res) => {
  try {
    const store = await UmkmStore.findByPk(req.params.id);
    if (!store) return res.status(404).json({ status: 'error', message: 'Toko tidak ditemukan' });
    if (String(store.owner_id) !== String(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Anda hanya dapat menghapus toko milik sendiri' });
    }

    await store.destroy();
    return res.status(200).json({ status: 'success', message: 'Toko berhasil dihapus' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};