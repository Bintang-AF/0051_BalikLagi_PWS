const { Op } = require('sequelize');
const { sequelize, RewardRedemption, Reward, MemberCard, UmkmStore, User } = require('../models');

exports.createRedemption = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { reward_id } = req.body;
    if (!reward_id) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'reward_id wajib diisi' });
    }

    const reward = await Reward.findByPk(reward_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!reward || !reward.is_active) {
      await t.rollback();
      return res.status(404).json({ status: 'error', message: 'Reward tidak ditemukan atau tidak aktif' });
    }
    if (reward.stock <= 0) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Stok reward sudah habis' });
    }

    const card = await MemberCard.findOne({
      where: { customer_id: req.user.id, store_id: reward.store_id },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!card || card.status !== 'ACTIVE') {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Anda belum menjadi member aktif di toko ini' });
    }
    if (card.points_balance < reward.points_required) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Saldo poin tidak mencukupi' });
    }

    await card.update({ points_balance: card.points_balance - reward.points_required }, { transaction: t });
    await reward.update({ stock: reward.stock - 1 }, { transaction: t });

    const redeemCode = `RDM-${reward.store_id}-${Date.now().toString().slice(-6)}`;
    const redemption = await RewardRedemption.create(
      {
        member_card_id: card.id,
        reward_id: reward.id,
        redeem_code: redeemCode,
        points_used: reward.points_required,
        status: 'PENDING',
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({
      status: 'success',
      message: 'Penukaran berhasil! Tunjukkan kode tiket ke kasir UMKM',
      data: redemption,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getRedemptions = async (req, res) => {
  try {
    const { search, status } = req.query;
    const where = {};
    if (status) where.status = status.toUpperCase();
    if (search) {
      where[Op.or] = [
        { redeem_code: { [Op.iLike]: `%${search}%` } },
        { '$reward.title$': { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (req.user.role === 'CUSTOMER') {
      const myCards = await MemberCard.findAll({ where: { customer_id: req.user.id }, attributes: ['id'] });
      where.member_card_id = { [Op.in]: myCards.map((c) => c.id) };

      const list = await RewardRedemption.findAll({
        where,
        include: [
          { model: Reward, as: 'reward', attributes: ['id', 'title', 'points_required'] },
          { model: MemberCard, as: 'memberCard', include: [{ model: UmkmStore, as: 'store', attributes: ['id', 'name'] }] },
        ],
        order: [['redeemed_at', 'DESC']],
      });
      return res.status(200).json({ status: 'success', count: list.length, data: list });
    }

    // ADMIN_UMKM
    const myStores = await UmkmStore.findAll({ where: { owner_id: req.user.id }, attributes: ['id'] });
    const storeIds = myStores.map((s) => s.id);

    const list = await RewardRedemption.findAll({
      where,
      include: [
        { model: Reward, as: 'reward', where: { store_id: { [Op.in]: storeIds } }, attributes: ['id', 'title', 'store_id'] },
        {
          model: MemberCard,
          as: 'memberCard',
          attributes: ['id', 'member_code'],
          include: [{ model: User, as: 'customer', attributes: ['id', 'full_name', 'phone_number'] }],
        },
      ],
      order: [['redeemed_at', 'DESC']],
    });
    return res.status(200).json({ status: 'success', count: list.length, data: list });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getRedemptionById = async (req, res) => {
  try {
    const redemption = await RewardRedemption.findByPk(req.params.id, {
      include: [
        { model: Reward, as: 'reward', include: [{ model: UmkmStore, as: 'store' }] },
        { model: MemberCard, as: 'memberCard' },
      ],
    });
    if (!redemption) return res.status(404).json({ status: 'error', message: 'Tiket penukaran tidak ditemukan' });

    const isOwner = String(redemption.reward.store.owner_id) === String(req.user.id);
    const isCustomer = String(redemption.memberCard.customer_id) === String(req.user.id);
    if (!isOwner && !isCustomer) return res.status(403).json({ status: 'error', message: 'Akses ditolak' });

    return res.status(200).json({ status: 'success', data: redemption });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateRedemptionStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { status } = req.body;
    const nextStatus = status ? status.toUpperCase() : '';
    if (!['COMPLETED', 'REJECTED'].includes(nextStatus)) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'status harus COMPLETED atau REJECTED' });
    }

    const redemption = await RewardRedemption.findByPk(req.params.id, {
      include: [{ model: Reward, as: 'reward', include: [{ model: UmkmStore, as: 'store' }] }],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!redemption) {
      await t.rollback();
      return res.status(404).json({ status: 'error', message: 'Tiket tidak ditemukan' });
    }
    if (String(redemption.reward.store.owner_id) !== String(req.user.id)) {
      await t.rollback();
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }
    if (redemption.status !== 'PENDING') {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: `Tiket sudah berstatus ${redemption.status}` });
    }

    if (nextStatus === 'REJECTED') {
      const card = await MemberCard.findByPk(redemption.member_card_id, { transaction: t, lock: t.LOCK.UPDATE });
      const reward = await Reward.findByPk(redemption.reward_id, { transaction: t, lock: t.LOCK.UPDATE });
      await card.update({ points_balance: card.points_balance + redemption.points_used }, { transaction: t });
      await reward.update({ stock: reward.stock + 1 }, { transaction: t });
    }

    await redemption.update({ status: nextStatus, verified_at: new Date() }, { transaction: t });
    await t.commit();

    return res.status(200).json({
      status: 'success',
      message: `Tiket berhasil diubah menjadi ${nextStatus}`,
      data: redemption,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteRedemption = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const redemption = await RewardRedemption.findByPk(req.params.id, {
      include: [{ model: MemberCard, as: 'memberCard' }],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!redemption) {
      await t.rollback();
      return res.status(404).json({ status: 'error', message: 'Tiket tidak ditemukan' });
    }
    if (String(redemption.memberCard.customer_id) !== String(req.user.id)) {
      await t.rollback();
      return res.status(403).json({ status: 'error', message: 'Anda hanya dapat membatalkan tiket milik sendiri' });
    }
    if (redemption.status !== 'PENDING') {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Hanya tiket berstatus PENDING yang dapat dibatalkan' });
    }

    const card = await MemberCard.findByPk(redemption.member_card_id, { transaction: t, lock: t.LOCK.UPDATE });
    const reward = await Reward.findByPk(redemption.reward_id, { transaction: t, lock: t.LOCK.UPDATE });

    await card.update({ points_balance: card.points_balance + redemption.points_used }, { transaction: t });
    await reward.update({ stock: reward.stock + 1 }, { transaction: t });
    await redemption.destroy({ transaction: t });
    await t.commit();

    return res.status(200).json({ status: 'success', message: 'Tiket dibatalkan, poin dan stok telah dikembalikan' });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ status: 'error', message: error.message });
  }
};