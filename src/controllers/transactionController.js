const { Op } = require('sequelize');
const { sequelize, PointTransaction, MemberCard, UmkmStore, User } = require('../models');

exports.createTransaction = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { member_card_id, transaction_amount, receipt_note } = req.body;
    if (!member_card_id || !transaction_amount || Number(transaction_amount) <= 0) {
      await t.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'member_card_id dan transaction_amount (> 0) wajib diisi',
      });
    }

    const card = await MemberCard.findByPk(member_card_id, {
      include: [{ model: UmkmStore, as: 'store' }],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!card) {
      await t.rollback();
      return res.status(404).json({ status: 'error', message: 'Kartu member tidak ditemukan' });
    }
    if (String(card.store.owner_id) !== String(req.user.id)) {
      await t.rollback();
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }
    if (card.status !== 'ACTIVE') {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Kartu member sedang tidak aktif' });
    }

    const amount = Number(transaction_amount);
    const pointsEarned = Math.floor(amount / card.store.min_spend_amount) * card.store.points_per_spend;

    const trx = await PointTransaction.create(
      {
        member_card_id: card.id,
        store_id: card.store_id,
        receipt_note: receipt_note || null,
        transaction_amount: amount,
        points_earned: pointsEarned,
      },
      { transaction: t }
    );

    await card.update({ points_balance: card.points_balance + pointsEarned }, { transaction: t });
    await t.commit();

    return res.status(201).json({
      status: 'success',
      message: 'Transaksi dicatat dan poin berhasil ditambahkan',
      data: { transaction: trx, new_points_balance: card.points_balance },
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getTransactions = async (req, res) => {
  try {
    const { search, store_id } = req.query;

    if (req.user.role === 'CUSTOMER') {
      const myCards = await MemberCard.findAll({ where: { customer_id: req.user.id }, attributes: ['id'] });
      const cardIds = myCards.map((c) => c.id);

      const where = { member_card_id: { [Op.in]: cardIds } };
      if (search) {
        where[Op.or] = [
          { receipt_note: { [Op.iLike]: `%${search}%` } },
          { '$store.name$': { [Op.iLike]: `%${search}%` } },
        ];
      }

      const transactions = await PointTransaction.findAll({
        where,
        include: [{ model: UmkmStore, as: 'store', attributes: ['id', 'name'] }],
        order: [['created_at', 'DESC']],
      });
      return res.status(200).json({ status: 'success', count: transactions.length, data: transactions });
    }

    // ADMIN_UMKM
    const myStores = await UmkmStore.findAll({ where: { owner_id: req.user.id }, attributes: ['id'] });
    const storeIds = myStores.map((s) => s.id);
    if (store_id && !storeIds.map(String).includes(String(store_id))) {
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }

    const where = { store_id: store_id ? store_id : { [Op.in]: storeIds } };
    if (search) {
      where[Op.or] = [
        { receipt_note: { [Op.iLike]: `%${search}%` } },
        { '$memberCard.customer.full_name$': { [Op.iLike]: `%${search}%` } },
      ];
    }

    const transactions = await PointTransaction.findAll({
      where,
      include: [
        { model: UmkmStore, as: 'store', attributes: ['id', 'name'] },
        {
          model: MemberCard,
          as: 'memberCard',
          attributes: ['id', 'member_code', 'points_balance'],
          include: [{ model: User, as: 'customer', attributes: ['id', 'full_name', 'phone_number'] }],
        },
      ],
      order: [['created_at', 'DESC']],
    });
    return res.status(200).json({ status: 'success', count: transactions.length, data: transactions });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getTransactionById = async (req, res) => {
  try {
    const trx = await PointTransaction.findByPk(req.params.id, {
      include: [
        { model: UmkmStore, as: 'store' },
        { model: MemberCard, as: 'memberCard' },
      ],
    });
    if (!trx) return res.status(404).json({ status: 'error', message: 'Transaksi tidak ditemukan' });

    const isOwner = String(trx.store.owner_id) === String(req.user.id);
    const isCustomer = String(trx.memberCard.customer_id) === String(req.user.id);
    if (!isOwner && !isCustomer) return res.status(403).json({ status: 'error', message: 'Akses ditolak' });

    return res.status(200).json({ status: 'success', data: trx });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateTransaction = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const trx = await PointTransaction.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store' }],
      transaction: t,
    });
    if (!trx) {
      await t.rollback();
      return res.status(404).json({ status: 'error', message: 'Transaksi tidak ditemukan' });
    }
    if (String(trx.store.owner_id) !== String(req.user.id)) {
      await t.rollback();
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }

    const { transaction_amount, receipt_note } = req.body;
    const newAmount = transaction_amount !== undefined ? Number(transaction_amount) : trx.transaction_amount;
    if (newAmount <= 0) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'transaction_amount harus > 0' });
    }

    const newPoints = Math.floor(newAmount / trx.store.min_spend_amount) * trx.store.points_per_spend;
    const diff = newPoints - trx.points_earned;

    const card = await MemberCard.findByPk(trx.member_card_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (card.points_balance + diff < 0) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Koreksi ditolak karena saldo poin pelanggan akan menjadi negatif' });
    }

    await trx.update(
      {
        transaction_amount: newAmount,
        points_earned: newPoints,
        receipt_note: receipt_note !== undefined ? receipt_note : trx.receipt_note,
      },
      { transaction: t }
    );
    await card.update({ points_balance: card.points_balance + diff }, { transaction: t });
    await t.commit();

    return res.status(200).json({
      status: 'success',
      message: 'Transaksi dan saldo poin berhasil disesuaikan',
      data: { transaction: trx, new_points_balance: card.points_balance },
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deleteTransaction = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const trx = await PointTransaction.findByPk(req.params.id, {
      include: [{ model: UmkmStore, as: 'store' }],
      transaction: t,
    });
    if (!trx) {
      await t.rollback();
      return res.status(404).json({ status: 'error', message: 'Transaksi tidak ditemukan' });
    }
    if (String(trx.store.owner_id) !== String(req.user.id)) {
      await t.rollback();
      return res.status(403).json({ status: 'error', message: 'Anda bukan pemilik toko ini' });
    }

    const card = await MemberCard.findByPk(trx.member_card_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (card.points_balance - trx.points_earned < 0) {
      await t.rollback();
      return res.status(400).json({ status: 'error', message: 'Pembatalan ditolak karena poin sudah terpakai (saldo tidak boleh negatif)' });
    }

    await card.update({ points_balance: card.points_balance - trx.points_earned }, { transaction: t });
    await trx.destroy({ transaction: t });
    await t.commit();

    return res.status(200).json({ status: 'success', message: 'Transaksi berhasil dibatalkan dan poin dikurangi' });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ status: 'error', message: error.message });
  }
};