const { db } = require('../database/db');
const { APPOINTMENT_STATUSES } = require('../config/constants');
const { AppError } = require('../middleware/errorHandler');
const { localDate } = require('../utils/date');
const { parseIdParam, requireText, requireDate, requireTime, requireEnum } = require('../utils/validators');

// Randevu sorgularında kullanılan ortak JOIN ifadesi
const APPOINTMENT_SELECT = `
  SELECT a.*,
         p.full_name AS patient_name,
         p.identity_no AS patient_identity_no,
         p.phone AS patient_phone,
         d.full_name AS doctor_name,
         d.department AS doctor_department,
         d.room_number AS doctor_room
  FROM appointments a
  INNER JOIN patients p ON p.id = a.patient_id
  INNER JOIN doctors d ON d.id = a.doctor_id
`;

// Ana sayfa özet sayılarını döndürür
function getDashboardStats(req, res, next) {
  try {
    const today = localDate();

    const totalPatients = db.prepare('SELECT COUNT(*) AS count FROM patients').get().count;
    const activeDoctors = db.prepare('SELECT COUNT(*) AS count FROM doctors WHERE is_active = 1').get().count;
    const todayAppointments = db.prepare("SELECT COUNT(*) AS count FROM appointments WHERE appointment_date = ? AND status != 'İptal'").get(today).count;
    const pendingAppointments = db.prepare("SELECT COUNT(*) AS count FROM appointments WHERE status = 'Bekliyor'").get().count;
    const completedAppointments = db.prepare("SELECT COUNT(*) AS count FROM appointments WHERE status = 'Tamamlandı'").get().count;
    const totalNotes = db.prepare('SELECT COUNT(*) AS count FROM medical_notes').get().count;

    res.json({
      success: true,
      data: {
        today,
        totalPatients,
        activeDoctors,
        todayAppointments,
        pendingAppointments,
        completedAppointments,
        totalNotes
      }
    });
  } catch (err) {
    next(err);
  }
}

// Randevuları filtrelere göre listeler
function listAppointments(req, res, next) {
  try {
    const { date, department, status, search } = req.query;
    const conditions = [];
    const params = [];

    if (date && date.trim()) {
      conditions.push('a.appointment_date = ?');
      params.push(date.trim());
    }
    if (department && department.trim()) {
      conditions.push('d.department = ?');
      params.push(department.trim());
    }
    if (status && status.trim()) {
      conditions.push('a.status = ?');
      params.push(status.trim());
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(p.full_name LIKE ? OR d.full_name LIKE ? OR a.complaint LIKE ? OR p.identity_no LIKE ?)');
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db.prepare(`
      ${APPOINTMENT_SELECT}
      ${whereClause}
      ORDER BY a.appointment_date DESC, a.appointment_time ASC
    `).all(...params);

    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

// Yeni randevu ekler ve çakışma kontrolü yapar
function createAppointment(req, res, next) {
  try {
    const patientId = parseIdParam(req.body.patient_id, 'Hasta');
    const doctorId = parseIdParam(req.body.doctor_id, 'Doktor');
    const appointmentDate = requireDate(req.body.appointment_date, 'Randevu Tarihi');
    const appointmentTime = requireTime(req.body.appointment_time, 'Randevu Saati');
    const complaint = requireText(req.body.complaint, 'Başvuru Şikayeti', 3, 300);

    const patient = db.prepare('SELECT id, full_name FROM patients WHERE id = ?').get(patientId);
    if (!patient) {
      throw new AppError('Seçilen hasta sistemde bulunamadı.', 404);
    }

    const doctor = db.prepare('SELECT id, full_name, is_active FROM doctors WHERE id = ?').get(doctorId);
    if (!doctor) {
      throw new AppError('Seçilen doktor sistemde bulunamadı.', 404);
    }
    if (!doctor.is_active) {
      throw new AppError('Seçilen doktor şu anda aktif değil, randevu oluşturulamaz.', 400);
    }

    const today = localDate();
    if (appointmentDate < today) {
      throw new AppError('Geçmiş bir tarihe yeni randevu oluşturulamaz.', 400);
    }

    // Aynı doktora aynı tarih ve saatte iptal edilmemiş başka randevu varsa engelle
    const conflict = db.prepare(`
      SELECT id FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status != 'İptal'
    `).get(doctorId, appointmentDate, appointmentTime);

    if (conflict) {
      throw new AppError(
        `${doctor.full_name} için ${appointmentDate} tarihinde ${appointmentTime} saatinde zaten başka bir randevu mevcut.`,
        409
      );
    }

    const result = db.prepare(`
      INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, complaint, status)
      VALUES (?, ?, ?, ?, ?, 'Bekliyor')
    `).run(patientId, doctorId, appointmentDate, appointmentTime, complaint);

    const created = db.prepare(`${APPOINTMENT_SELECT} WHERE a.id = ?`).get(result.lastInsertRowid);
    res.status(201).json({
      success: true,
      message: 'Randevu başarıyla oluşturuldu.',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

// Randevu bilgilerini günceller
function updateAppointment(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Randevu');
    const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Güncellenecek randevu bulunamadı.', 404);
    }

    const patientId = parseIdParam(req.body.patient_id, 'Hasta');
    const doctorId = parseIdParam(req.body.doctor_id, 'Doktor');
    const appointmentDate = requireDate(req.body.appointment_date, 'Randevu Tarihi');
    const appointmentTime = requireTime(req.body.appointment_time, 'Randevu Saati');
    const complaint = requireText(req.body.complaint, 'Başvuru Şikayeti', 3, 300);
    const status = req.body.status
      ? requireEnum(req.body.status, APPOINTMENT_STATUSES, 'Randevu Durumu')
      : existing.status;

    if (status !== 'İptal') {
      const conflict = db.prepare(`
        SELECT id FROM appointments
        WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status != 'İptal' AND id != ?
      `).get(doctorId, appointmentDate, appointmentTime, id);

      if (conflict) {
        throw new AppError('Seçilen doktorun bu tarih ve saatte başka bir aktif randevusu bulunuyor.', 409);
      }
    }

    db.prepare(`
      UPDATE appointments
      SET patient_id = ?, doctor_id = ?, appointment_date = ?, appointment_time = ?, complaint = ?, status = ?
      WHERE id = ?
    `).run(patientId, doctorId, appointmentDate, appointmentTime, complaint, status, id);

    const updated = db.prepare(`${APPOINTMENT_SELECT} WHERE a.id = ?`).get(id);
    res.json({
      success: true,
      message: 'Randevu bilgileri güncellendi.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

// Yalnızca randevu durumunu günceller
function updateAppointmentStatus(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Randevu');
    const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Randevu bulunamadı.', 404);
    }

    const status = requireEnum(req.body.status, APPOINTMENT_STATUSES, 'Randevu Durumu');
    if (status !== 'İptal') {
      const conflict = db.prepare(`
        SELECT id FROM appointments
        WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status != 'İptal' AND id != ?
      `).get(existing.doctor_id, existing.appointment_date, existing.appointment_time, id);

      if (conflict) {
        throw new AppError(
          'Bu tarih ve saatte seçili doktorun başka bir aktif randevusu olduğu için durum güncellenemez.',
          409
        );
      }
    }

    db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);

    const updated = db.prepare(`${APPOINTMENT_SELECT} WHERE a.id = ?`).get(id);
    res.json({
      success: true,
      message: `Randevu durumu "${status}" olarak güncellendi.`,
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

// Randevu kaydını siler
function deleteAppointment(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Randevu');
    const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Silinecek randevu bulunamadı.', 404);
    }

    db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
    res.json({
      success: true,
      message: 'Randevu kaydı silindi.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardStats,
  listAppointments,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment
};
