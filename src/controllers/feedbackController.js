const { db } = require('../database/db');
const { FEEDBACK_STATUSES } = require('../config/constants');
const { AppError } = require('../middleware/errorHandler');
const { parseIdParam, requireText, requireEmail, requireEnum } = require('../utils/validators');

/**
 * Hasta geri bildirim ve iletişim mesajlarını listeler.
 */
function listFeedbacks(req, res, next) {
  try {
    const rows = db.prepare('SELECT * FROM feedbacks ORDER BY id DESC').all();
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * Yeni iletişim / memnuniyet formu kaydı ekler.
 */
function createFeedback(req, res, next) {
  try {
    const senderName = requireText(req.body.sender_name, 'Ad Soyad', 2, 100);
    const senderEmail = requireEmail(req.body.sender_email);
    const subject = requireText(req.body.subject, 'Konu', 3, 150);
    const message = requireText(req.body.message, 'Mesaj', 10, 1000);

    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError('Memnuniyet puanı 1 ile 5 arasında olmalıdır.', 400);
    }

    const result = db.prepare(`
      INSERT INTO feedbacks (sender_name, sender_email, subject, rating, message, status)
      VALUES (?, ?, ?, ?, ?, 'Yeni')
    `).run(senderName, senderEmail, subject, rating, message);

    const created = db.prepare('SELECT * FROM feedbacks WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({
      success: true,
      message: 'Geri bildiriminiz başarıyla kaydedildi. Teşekkür ederiz.',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Geri bildirim durumunu (Yeni / İncelendi) günceller.
 */
function updateFeedbackStatus(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Geri Bildirim');
    const existing = db.prepare('SELECT * FROM feedbacks WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Geri bildirim kaydı bulunamadı.', 404);
    }

    const status = requireEnum(req.body.status, FEEDBACK_STATUSES, 'Durum');
    db.prepare('UPDATE feedbacks SET status = ? WHERE id = ?').run(status, id);

    const updated = db.prepare('SELECT * FROM feedbacks WHERE id = ?').get(id);
    res.json({
      success: true,
      message: `Mesaj durumu "${status}" olarak güncellendi.`,
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Geri bildirim kaydını siler.
 */
function deleteFeedback(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Geri Bildirim');
    const existing = db.prepare('SELECT * FROM feedbacks WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Silinecek geri bildirim bulunamadı.', 404);
    }

    db.prepare('DELETE FROM feedbacks WHERE id = ?').run(id);
    res.json({
      success: true,
      message: 'Geri bildirim kaydı silindi.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listFeedbacks,
  createFeedback,
  updateFeedbackStatus,
  deleteFeedback
};
