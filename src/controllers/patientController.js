const { db } = require('../database/db');
const { BLOOD_TYPES } = require('../config/constants');
const { AppError } = require('../middleware/errorHandler');
const {
  parseIdParam,
  requireText,
  requireIdentityNo,
  requirePhone,
  requireDate,
  requireEnum
} = require('../utils/validators');

/**
 * Hastaları arama ve kan grubu filtresine göre listeler.
 */
function listPatients(req, res, next) {
  try {
    const { search, bloodType } = req.query;
    const conditions = [];
    const params = [];

    if (bloodType) {
      conditions.push('p.blood_type = ?');
      params.push(bloodType.trim());
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(p.full_name LIKE ? OR p.identity_no LIKE ? OR p.phone LIKE ?)');
      params.push(term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const patients = db.prepare(`
      SELECT p.*,
        (SELECT COUNT(*) FROM appointments a WHERE a.patient_id = p.id) AS total_appointments
      FROM patients p
      ${whereClause}
      ORDER BY p.id DESC
    `).all(...params);

    res.json({ success: true, data: patients });
  } catch (err) {
    next(err);
  }
}

/**
 * Yeni hasta kaydı oluşturur.
 */
function createPatient(req, res, next) {
  try {
    const fullName = requireText(req.body.full_name, 'Hasta Adı Soyadı', 3, 100);
    const identityNo = requireIdentityNo(req.body.identity_no);
    const phone = requirePhone(req.body.phone);
    const birthDate = requireDate(req.body.birth_date, 'Doğum Tarihi');
    const bloodType = requireEnum(req.body.blood_type, BLOOD_TYPES, 'Kan Grubu');
    const chronicNotes = typeof req.body.chronic_notes === 'string'
      ? req.body.chronic_notes.trim().slice(0, 500)
      : '';

    const today = new Date().toISOString().slice(0, 10);
    if (birthDate > today) {
      throw new AppError('Doğum tarihi bugünden ileri bir tarih olamaz.', 400);
    }

    const duplicate = db.prepare('SELECT id FROM patients WHERE identity_no = ?').get(identityNo);
    if (duplicate) {
      throw new AppError('Bu TC Kimlik Numarası ile kayıtlı bir hasta zaten mevcut.', 409);
    }

    const result = db.prepare(`
      INSERT INTO patients (full_name, identity_no, phone, birth_date, blood_type, chronic_notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(fullName, identityNo, phone, birthDate, bloodType, chronicNotes);

    const created = db.prepare('SELECT * FROM patients WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({
      success: true,
      message: 'Hasta kaydı oluşturuldu.',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Mevcut hasta kaydını günceller.
 */
function updatePatient(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Hasta');
    const existing = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Güncellenecek hasta bulunamadı.', 404);
    }

    const fullName = requireText(req.body.full_name, 'Hasta Adı Soyadı', 3, 100);
    const identityNo = requireIdentityNo(req.body.identity_no);
    const phone = requirePhone(req.body.phone);
    const birthDate = requireDate(req.body.birth_date, 'Doğum Tarihi');
    const bloodType = requireEnum(req.body.blood_type, BLOOD_TYPES, 'Kan Grubu');
    const chronicNotes = typeof req.body.chronic_notes === 'string'
      ? req.body.chronic_notes.trim().slice(0, 500)
      : '';

    const duplicate = db.prepare('SELECT id FROM patients WHERE identity_no = ? AND id != ?').get(identityNo, id);
    if (duplicate) {
      throw new AppError('Bu TC Kimlik Numarası başka bir hastaya kayıtlı.', 409);
    }

    db.prepare(`
      UPDATE patients
      SET full_name = ?, identity_no = ?, phone = ?, birth_date = ?, blood_type = ?, chronic_notes = ?
      WHERE id = ?
    `).run(fullName, identityNo, phone, birthDate, bloodType, chronicNotes, id);

    const updated = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
    res.json({
      success: true,
      message: 'Hasta bilgileri güncellendi.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Hasta kaydını siler.
 */
function deletePatient(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Hasta');
    const existing = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Silinecek hasta bulunamadı.', 404);
    }

    db.prepare('DELETE FROM patients WHERE id = ?').run(id);
    res.json({
      success: true,
      message: `${existing.full_name} hasta kaydı silindi.`
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPatients,
  createPatient,
  updatePatient,
  deletePatient
};
