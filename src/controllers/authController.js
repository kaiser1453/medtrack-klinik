const bcrypt = require('bcryptjs');
const { db } = require('../database/db');
const { USER_ROLES } = require('../config/constants');
const { AppError } = require('../middleware/errorHandler');
const { signToken } = require('../middleware/authMiddleware');
const { requireText, requireEmail, requireEnum } = require('../utils/validators');

/**
 * E-posta ve şifre ile personel girişi yapar.
 */
function login(req, res, next) {
  try {
    const email = requireEmail(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!password) {
      throw new AppError('Şifre alanı zorunludur.', 400);
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw new AppError('E-posta adresi veya şifre hatalı.', 401);
    }

    const safeUser = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      title: user.title
    };
    const token = signToken(safeUser);

    res.json({
      success: true,
      message: 'Giriş başarılı.',
      data: { token, user: safeUser }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Yeni klinik personeli hesabı oluşturur.
 */
function register(req, res, next) {
  try {
    const fullName = requireText(req.body.full_name, 'Ad Soyad', 3, 100);
    const email = requireEmail(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (password.length < 6) {
      throw new AppError('Şifre en az 6 karakter olmalıdır.', 400);
    }

    const role = req.body.role
      ? requireEnum(req.body.role, USER_ROLES, 'Görev Rolü')
      : 'personel';
    const title = req.body.title
      ? requireText(req.body.title, 'Ünvan', 2, 80)
      : 'Klinik Personeli';

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      throw new AppError('Bu e-posta adresiyle kayıtlı bir personel zaten var.', 409);
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, role, title)
      VALUES (?, ?, ?, ?, ?)
    `).run(fullName, email, passwordHash, role, title);

    const safeUser = {
      id: Number(result.lastInsertRowid),
      full_name: fullName,
      email,
      role,
      title
    };
    const token = signToken(safeUser);

    res.status(201).json({
      success: true,
      message: 'Personel kaydı oluşturuldu ve oturum açıldı.',
      data: { token, user: safeUser }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Aktif oturum sahibinin bilgilerini döner.
 */
function getMe(req, res) {
  res.json({
    success: true,
    data: {
      id: req.user.id,
      full_name: req.user.full_name,
      email: req.user.email,
      role: req.user.role,
      title: req.user.title
    }
  });
}

/**
 * Kayıtlı personelleri (şifre hash'i olmadan) listeler.
 */
function listUsers(req, res, next) {
  try {
    const users = db.prepare(`
      SELECT id, full_name, email, role, title, created_at
      FROM users
      ORDER BY id DESC
    `).all();

    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  login,
  register,
  getMe,
  listUsers
};
