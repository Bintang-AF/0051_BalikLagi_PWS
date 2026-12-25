const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User, RefreshToken } = require('../models');

const generateAccessToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '30m' }
  );

const generateRefreshToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

exports.register = async (req, res) => {
  try {
    const { full_name, email, phone_number, password, role } = req.body;

    if (!full_name || !email || !phone_number || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'full_name, email, phone_number, dan password wajib diisi',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ status: 'error', message: 'Format email tidak valid' });
    }

    const phoneRegex = /^[0-9+]{9,15}$/;
    if (!phoneRegex.test(phone_number)) {
      return res.status(400).json({ status: 'error', message: 'Format nomor HP tidak valid (9-15 digit)' });
    }

    if (password.length < 6) {
      return res.status(400).json({ status: 'error', message: 'Password minimal 6 karakter' });
    }

    const validRoles = ['ADMIN_UMKM', 'CUSTOMER'];
    const userRole = role ? role.toUpperCase() : 'CUSTOMER';
    if (!validRoles.includes(userRole)) {
      return res.status(400).json({
        status: 'error',
        message: 'Role harus ADMIN_UMKM atau CUSTOMER',
      });
    }

    const existingUser = await User.findOne({
      where: { [Op.or]: [{ email }, { phone_number }] },
    });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'Email atau nomor HP sudah terdaftar',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      full_name,
      email,
      phone_number,
      password_hash,
      role: userRole,
    });

    return res.status(201).json({
      status: 'success',
      message: 'Registrasi berhasil',
      data: {
        id: newUser.id,
        full_name: newUser.full_name,
        email: newUser.email,
        phone_number: newUser.phone_number,
        role: newUser.role,
      },
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { identifier, email, phone_number, password } = req.body;
    const loginKey = identifier || email || phone_number;

    if (!loginKey || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email/nomor HP dan password wajib diisi',
      });
    }

    const user = await User.findOne({
      where: { [Op.or]: [{ email: loginKey }, { phone_number: loginKey }] },
    });

    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Kredensial tidak valid' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ status: 'error', message: 'Kredensial tidak valid' });
    }

    const access_token = generateAccessToken(user);
    const refresh_token = generateRefreshToken(user);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create({
      user_id: user.id,
      token: refresh_token,
      expires_at: expiresAt,
    });

    return res.status(200).json({
      status: 'success',
      message: 'Login berhasil',
      data: {
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          phone_number: user.phone_number,
          role: user.role,
        },
        access_token,
        refresh_token,
      },
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) {
      return res.status(400).json({ status: 'error', message: 'refresh_token wajib dikirim' });
    }

    const storedToken = await RefreshToken.findOne({ where: { token: refresh_token } });
    if (!storedToken) {
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token tidak terdaftar atau sudah di-logout',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      await storedToken.destroy();
      return res.status(401).json({ status: 'error', message: 'Refresh token kedaluwarsa' });
    }

    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ status: 'error', message: 'User tidak ditemukan' });
    }

    const new_access_token = generateAccessToken(user);
    return res.status(200).json({
      status: 'success',
      message: 'Access token berhasil diperbarui',
      data: { access_token: new_access_token },
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.logout = async (req, res) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) {
      return res.status(400).json({ status: 'error', message: 'refresh_token wajib dikirim' });
    }

    const deleted = await RefreshToken.destroy({ where: { token: refresh_token } });
    if (!deleted) {
      return res.status(404).json({ status: 'error', message: 'Refresh token tidak ditemukan' });
    }

    return res.status(200).json({ status: 'success', message: 'Logout berhasil' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'full_name', 'email', 'phone_number', 'role', 'created_at'],
    });
    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User tidak ditemukan' });
    }
    return res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};