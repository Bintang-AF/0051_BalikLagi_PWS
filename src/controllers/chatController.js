const { MemberCard, UmkmStore, Reward, RewardRedemption } = require('../models');

exports.chatWithAssistant = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ status: 'error', message: 'message wajib diisi' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ status: 'error', message: 'GEMINI_API_KEY belum dikonfigurasi di server' });
    }

    let contextData = {};

    if (req.user.role === 'CUSTOMER') {
      const cards = await MemberCard.findAll({
        where: { customer_id: req.user.id },
        include: [
          {
            model: UmkmStore,
            as: 'store',
            attributes: ['id', 'name', 'category', 'min_spend_amount', 'points_per_spend'],
            include: [
              {
                model: Reward,
                as: 'rewards',
                where: { is_active: true },
                required: false,
                attributes: ['id', 'title', 'points_required', 'stock'],
              },
            ],
          },
        ],
      });
      contextData = { role: 'CUSTOMER', member_cards: cards };
    } else {
      const stores = await UmkmStore.findAll({
        where: { owner_id: req.user.id },
        attributes: ['id', 'name', 'category', 'min_spend_amount', 'points_per_spend'],
        include: [{ model: Reward, as: 'rewards', attributes: ['id', 'title', 'points_required', 'stock', 'is_active'] }],
      });
      const storeIds = stores.map((s) => s.id);
      const pendingRedemptions = storeIds.length
        ? await RewardRedemption.count({
            where: { status: 'PENDING' },
            include: [{ model: Reward, as: 'reward', where: { store_id: storeIds } }],
          })
        : 0;
      contextData = { role: 'ADMIN_UMKM', stores, pending_redemptions: pendingRedemptions };
    }

    const systemPrompt =
      'Kamu adalah Asisten AI resmi aplikasi BalikLagi (kartu loyalitas digital UMKM). ' +
      'Jawab dalam Bahasa Indonesia yang ringkas, ramah, dan akurat berdasarkan DATA PENGGUNA berikut. ' +
      'Jangan mengarang saldo poin atau hadiah yang tidak ada di data.\n\n' +
      `DATA PENGGUNA:\n${JSON.stringify(contextData)}`;

    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: message }] }],
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      return res.status(502).json({
        status: 'error',
        message: 'Gagal mendapatkan respons dari Gemini API',
        detail: result.error?.message || result,
      });
    }

    const reply =
      result.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Maaf, aku belum bisa menjawab pertanyaan itu saat ini.';

    return res.status(200).json({
      status: 'success',
      data: { role: req.user.role, reply },
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};