const { Op } = require('sequelize');
const { MemberCard, UmkmStore, User } = require('../models');

exports.createMemberCard = async (req, res) => {
  try {
    const { store_id, phone_number, notes } = req.body;
    if (!store_id) {
      return res.status(400).json({ status: 'error', message: 'store_id wajib diisi' });
    }

    const store = await UmkmStore.findByPk(store_id);
    if (!store) return res.status(404).json({ status: 'error', message: 'Toko tidak ditemukan' });

    let customerId = req.user.id;
    if (req.user.role === 'ADMIN_UMKM') {
      if (String(store.owner_id) !== String(req.user.id)) {
        return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
      }
      if (!phone_number) {
        return res.status(400).json({ status: 'error', message: 'phone_number pelanggan wajib diisi' });
      }
      const customer = await User.findOne({ where: { phone_number, role: 'CUSTOMER' } });
      if (!customer) {
        return res.status(404).json({ status: 'error', message: 'Pelanggan dengan nomor HP tersebut tidak ditemukan' });
      }
      customerId = customer.id;
    }

    const existing = await MemberCard.findOne({ where: { customer_id: customerId, store_id } });
    if (existing) {
      return res.status(409).json({ status: 'error', message: 'Pelanggan sudah terdaftar sebagai member toko ini' });
    }

    const memberCode = `BL-${store_id}-${Date.now().toString().slice(-6)}`;
    const card = await MemberCard.create({
      customer_id: customerId,
      store_id,
      member_code: memberCode,
      points_balance: 0,
      status: 'ACTIVE',
      notes: notes || null,
    });

    return res.status(201).json({ status: 'success', message: 'Kartu member berhasil dibuat', data: card });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getMemberCards = async (req, res) => {
  try {
    const { search, store_id } = req.query;

    if (req.user.role === 'CUSTOMER') {
      const storeWhere = search ? { name: { [Op.iLike]: `%${search}%` } } : undefined;
      const cards = await MemberCard.findAll({
        where: { customer_id: req.user.id },
        include: [{ model: UmkmStore, as: 'store', where: storeWhere }],
        order: [['joined_at', 'DESC']],
      });
      return res.status(200).json({ status: 'success', count: cards.length, data: cards });
    }

    // ADMIN_UMKM: melihat member pada toko miliknya
    const myStores = await UmkmStore.findAll({ where: { owner_id: req.user.id }, attributes: ['id'] });
    const myStoreIds = myStores.map((s) => s.id);
    const where = { store_id: store_id ? store_id : { [Op.in]: myStoreIds } };

    if (store_id && !myStoreIds.map(String).includes(String(store_id))) {
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }

    const customerWhere = search
      ? {
          [Op.or]: [
            { full_name: { [Op.iLike]: `%${search}%` } },
            { phone_number: { [Op.iLike]: `%${search}%` } },
          ],
        }
      : undefined;

    const cards = await MemberCard.findAll({
      where,
      include: [
        { model: User, as: 'customer', attributes: ['id', 'full_name', 'email', 'phone_number'], where: customerWhere },
        { model: UmkmStore, as: 'store', attributes: ['id', 'name', 'category'] },
      ],
      order: [['joined_at', 'DESC']],
    });
    return res.status(200).json({ status: 'success', count: cards.length, data: cards });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getMemberCardById = async (req, res) => {
  try {
    const card = await MemberCard.findByPk(req.params.id, {
      include: [
        { model: User, as: 'customer', attributes: ['id', 'full_name', 'email', 'phone_number'] },
        { model: UmkmStore, as: 'store' },
      ],
    });
    if (!card) return res.status(404).json({ status: 'error', message: 'Kartu member tidak ditemukan' });

    const isOwner = String(card.store.owner_id) === String(req.user.id);
    const isCustomer = String(card.customer_id) === String(req.user.id);
    if (!isOwner && !isCustomer) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak' });
    }
    return res.status(200).json({ status: 'success', data: card });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateMemberCard = async (req, res) => {
  try {
    const card = await MemberCard.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store' }],
    });
    if (!card) return res.status(404).json({ status: 'error', message: 'Kartu member tidak ditemukan' });
    if (String(card.store.owner_id) !== String(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko dari kartu ini' });
    }

    const { status, notes } = req.body;
    if (status && !['ACTIVE', 'INACTIVE'].includes(status.toUpperCase())) {
      return res.status(400).json({ status: 'error', message: 'status harus ACTIVE atau INACTIVE' });
    }

    await card.update({
      status: status ? status.toUpperCase() : card.status,
      notes: notes !== undefined ? notes : card.notes,
    });
    return res.status(200).json({ status: 'success', message: 'Kartu member berhasil diperbarui', data: card });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteMemberCard = async (req, res) => {
  try {
    const card = await MemberCard.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store' }],
    });
    if (!card) return res.status(404).json({ status: 'error', message: 'Kartu member tidak ditemukan' });

    const isOwner = String(card.store.owner_id) === String(req.user.id);
    const isCustomer = String(card.customer_id) === String(req.user.id);
    if (!isOwner && !isCustomer) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak' });
    }

    await card.destroy();
    return res.status(200).json({ status: 'success', message: 'Kartu member berhasil dihapus' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};