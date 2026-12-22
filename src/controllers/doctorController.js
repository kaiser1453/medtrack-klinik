const { db } = require('../database/db');
const { DEPARTMENTS } = require('../config/constants');
const { AppError } = require('../middleware/errorHandler');
const { parseIdParam, requireText, requirePhone, requireEnum } = require('../utils/validators');

// Doktor ekleme ve guncelleme isteklerini dogrular
function parseDoctorBody(body) {
  const fullName = requireText(body.full_name, 'Doktor Adı Soyadı', 3, 100);
  const department = requireEnum(body.department, DEPARTMENTS, 'Poliklinik');
  const roomNumber = requireText(body.room_number, 'Oda Numarası', 2, 20);
  const phone = requirePhone(body.phone);
  const workingHours = requireText(body.working_hours || '09:00 - 17:00', 'Çalışma Saatleri', 5, 40);
  const isActive = body.is_active === false || body.is_active === 0 ? 0 : 1;

  return { fullName, department, roomNumber, phone, workingHours, isActive };
}

// Doktorlari filtrelere gore listeler
function listDoctors(req, res, next) {
  try {
    const { department, search, activeOnly } = req.query;
    const conditions = [];
    const params = [];

    if (department) {
      conditions.push('department = ?');
      params.push(department.trim());
    }
    if (activeOnly === 'true' || activeOnly === '1') {
      conditions.push('is_active = 1');
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(full_name LIKE ? OR department LIKE ? OR room_number LIKE ?)');
      params.push(term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const doctors = db.prepare(`
      SELECT d.*,
        (SELECT COUNT(*) FROM appointments a WHERE a.doctor_id = d.id AND a.status = 'Bekliyor') AS pending_appointments
      FROM doctors d
      ${whereClause}
      ORDER BY d.is_active DESC, d.full_name ASC
    `).all(...params);

    res.json({ success: true, data: doctors });
  } catch (err) {
    next(err);
  }
}

// Yeni doktor ekler
function createDoctor(req, res, next) {
  try {
    const { fullName, department, roomNumber, phone, workingHours, isActive } = parseDoctorBody(req.body);

    const result = db.prepare(`
      INSERT INTO doctors (full_name, department, room_number, phone, working_hours, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(fullName, department, roomNumber, phone, workingHours, isActive);

    const created = db.prepare('SELECT * FROM doctors WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({
      success: true,
      message: 'Doktor kaydı başarıyla eklendi.',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

// Mevcut doktoru gunceller
function updateDoctor(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Doktor');
    const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Güncellenecek doktor bulunamadı.', 404);
    }

    const { fullName, department, roomNumber, phone, workingHours, isActive } = parseDoctorBody(req.body);

    db.prepare(`
      UPDATE doctors
      SET full_name = ?, department = ?, room_number = ?, phone = ?, working_hours = ?, is_active = ?
      WHERE id = ?
    `).run(fullName, department, roomNumber, phone, workingHours, isActive, id);

    const updated = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    res.json({
      success: true,
      message: 'Doktor bilgileri güncellendi.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

// Doktor kaydini siler
function deleteDoctor(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Doktor');
    const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Silinecek doktor bulunamadı.', 404);
    }

    db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
    res.json({
      success: true,
      message: `${existing.full_name} sistemden silindi.`
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listDoctors,
  createDoctor,
  updateDoctor,
  deleteDoctor
};
