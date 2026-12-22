const { db } = require('../database/db');
const { AppError } = require('../middleware/errorHandler');
const { parseIdParam, requireText } = require('../utils/validators');

const NOTE_SELECT = `
  SELECT n.*,
         a.appointment_date,
         a.appointment_time,
         a.complaint,
         p.id AS patient_id,
         p.full_name AS patient_name,
         p.identity_no AS patient_identity_no,
         d.full_name AS doctor_name,
         d.department AS doctor_department
  FROM medical_notes n
  INNER JOIN appointments a ON a.id = n.appointment_id
  INNER JOIN patients p ON p.id = a.patient_id
  INNER JOIN doctors d ON d.id = a.doctor_id
`;

// Muayene notlarını listeler
function listNotes(req, res, next) {
  try {
    const { search, patientId } = req.query;
    const conditions = [];
    const params = [];

    if (patientId) {
      conditions.push('p.id = ?');
      params.push(parseIdParam(patientId, 'Hasta'));
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(p.full_name LIKE ? OR d.full_name LIKE ? OR n.diagnosis LIKE ? OR n.prescription LIKE ?)');
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const notes = db.prepare(`
      ${NOTE_SELECT}
      ${whereClause}
      ORDER BY n.id DESC
    `).all(...params);

    res.json({ success: true, data: notes });
  } catch (err) {
    next(err);
  }
}

// Randevuya not ekler ve bekleyen randevuyu Tamamlandı yapar
function createNote(req, res, next) {
  try {
    const appointmentId = parseIdParam(req.body.appointment_id, 'Randevu');
    const diagnosis = requireText(req.body.diagnosis, 'Tanı / Teşhis', 3, 200);
    const prescription = requireText(req.body.prescription, 'Reçete / Tedavi Planı', 3, 500);
    const doctorNotes = typeof req.body.doctor_notes === 'string'
      ? req.body.doctor_notes.trim().slice(0, 800)
      : '';

    const appointment = db.prepare(`
      SELECT a.*, d.full_name AS doctor_name
      FROM appointments a
      INNER JOIN doctors d ON d.id = a.doctor_id
      WHERE a.id = ?
    `).get(appointmentId);

    if (!appointment) {
      throw new AppError('Seçilen randevu bulunamadı.', 404);
    }
    if (appointment.status === 'İptal') {
      throw new AppError('İptal edilmiş bir randevuya muayene notu eklenemez.', 400);
    }

    const recordedBy = req.user ? req.user.full_name : appointment.doctor_name;

    let newId;
    db.exec('BEGIN');
    try {
      const result = db.prepare(`
        INSERT INTO medical_notes (appointment_id, diagnosis, prescription, doctor_notes, recorded_by)
        VALUES (?, ?, ?, ?, ?)
      `).run(appointmentId, diagnosis, prescription, doctorNotes, recordedBy);

      if (appointment.status === 'Bekliyor') {
        db.prepare("UPDATE appointments SET status = 'Tamamlandı' WHERE id = ?").run(appointmentId);
      }
      newId = result.lastInsertRowid;
      db.exec('COMMIT');
    } catch (txErr) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Rollback zaten yapılmışsa yoksay
      }
      throw txErr;
    }

    const created = db.prepare(`${NOTE_SELECT} WHERE n.id = ?`).get(newId);

    res.status(201).json({
      success: true,
      message: 'Muayene ve reçete notu kaydedildi.',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

// Muayene notunu günceller
function updateNote(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Muayene Notu');
    const existing = db.prepare('SELECT * FROM medical_notes WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Güncellenecek muayene notu bulunamadı.', 404);
    }

    const diagnosis = requireText(req.body.diagnosis, 'Tanı / Teşhis', 3, 200);
    const prescription = requireText(req.body.prescription, 'Reçete / Tedavi Planı', 3, 500);
    const doctorNotes = typeof req.body.doctor_notes === 'string'
      ? req.body.doctor_notes.trim().slice(0, 800)
      : '';

    db.prepare(`
      UPDATE medical_notes
      SET diagnosis = ?, prescription = ?, doctor_notes = ?
      WHERE id = ?
    `).run(diagnosis, prescription, doctorNotes, id);

    const updated = db.prepare(`${NOTE_SELECT} WHERE n.id = ?`).get(id);
    res.json({
      success: true,
      message: 'Muayene notu güncellendi.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

// Muayene notunu siler
function deleteNote(req, res, next) {
  try {
    const id = parseIdParam(req.params.id, 'Muayene Notu');
    const existing = db.prepare('SELECT * FROM medical_notes WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError('Silinecek muayene notu bulunamadı.', 404);
    }

    db.prepare('DELETE FROM medical_notes WHERE id = ?').run(id);
    res.json({
      success: true,
      message: 'Muayene notu silindi.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotes,
  createNote,
  updateNote,
  deleteNote
};
