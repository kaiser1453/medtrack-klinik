const fs = require('fs');
const path = require('path');
const sqlite = require('node:sqlite');
const bcrypt = require('bcryptjs');

const SqliteDatabase = sqlite.DatabaseSync || sqlite.Database;

const dataDir = process.env.DB_DIR || path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'medtrack.db');
const db = new SqliteDatabase(dbPath);

// Foreign key bütünlüğünü ve eşzamanlı okuma performansını etkinleştir
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

/**
 * node:sqlite için işlem (transaction) yardımcı metodu.
 */
db.transaction = function createTransaction(fn) {
  return (...args) => {
    db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn(...args);
      db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // Zaten rollback edildiyse yoksay
      }
      throw err;
    }
  };
};

/**
 * Veritabanı tablolarını oluşturur ve sistem boşsa örnek başlangıç verilerini yükler.
 * Ücretsiz barındırma platformlarında yeniden başlatma sonrası sitenin dolu açılmasını sağlar.
 */
function initializeDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  seedInitialData();
}

/**
 * Tarih üretici yardımcı: bugünden offset gün sonrasını YYYY-MM-DD biçiminde döner.
 */
function getRelativeDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

/**
 * Tablolar boşsa örnek personel, doktor, hasta, randevu, muayene notu ve geri bildirim ekler.
 */
function seedInitialData() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, role, title)
      VALUES (?, ?, ?, ?, ?)
    `);
    const demoHash = bcrypt.hashSync('Klinik2026!', 10);
    insertUser.run('Uzm. Dr. Ayşe Demir', 'dr.ayse@medtrack.local', demoHash, 'admin', 'Başhekim / Dahiliye');
    insertUser.run('Selin Yılmaz', 'sekreter@medtrack.local', demoHash, 'personel', 'Hasta Kabul Sorumlusu');
  }

  const doctorCount = db.prepare('SELECT COUNT(*) AS count FROM doctors').get().count;
  if (doctorCount === 0) {
    const insertDoctor = db.prepare(`
      INSERT INTO doctors (full_name, department, room_number, phone, working_hours, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertDoctor.run('Uzm. Dr. Ayşe Demir', 'Dahiliye', 'A-101', '05321001122', '09:00 - 17:00', 1);
    insertDoctor.run('Prof. Dr. Kerem Aksoy', 'Kardiyoloji', 'B-204', '05321003344', '09:30 - 16:30', 1);
    insertDoctor.run('Op. Dr. Zeynep Kaya', 'Göz Hastalıkları', 'C-108', '05321005566', '08:30 - 16:00', 1);
    insertDoctor.run('Uzm. Dr. Mert Özkan', 'Ortopedi', 'B-102', '05321007788', '10:00 - 18:00', 1);
    insertDoctor.run('Uzm. Dr. Elif Arslan', 'Pediatri', 'A-105', '05321009900', '09:00 - 17:00', 1);
  }

  const patientCount = db.prepare('SELECT COUNT(*) AS count FROM patients').get().count;
  if (patientCount === 0) {
    const insertPatient = db.prepare(`
      INSERT INTO patients (full_name, identity_no, phone, birth_date, blood_type, chronic_notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertPatient.run('Ahmet Yıldırım', '12345678901', '05412223344', '1988-04-15', 'A+', 'Hafif hipertansiyon takibi');
    insertPatient.run('Fatma Çelik', '23456789012', '05423334455', '1995-09-22', '0+', 'Bilinen kronik rahatsızlık yok');
    insertPatient.run('Mehmet Şahin', '34567890123', '05434445566', '1976-11-03', 'B+', 'Tip 2 Diyabet, düzenli ilaç');
    insertPatient.run('Zehra Koç', '45678901234', '05445556677', '2001-01-19', 'AB+', 'Mevsimsel alerji');
    insertPatient.run('Emre Aydın', '56789012345', '05456667788', '1992-07-08', 'A-', 'Penisilin alerjisi mevcut');
  }

  const appointmentCount = db.prepare('SELECT COUNT(*) AS count FROM appointments').get().count;
  if (appointmentCount === 0) {
    const today = getRelativeDate(0);
    const tomorrow = getRelativeDate(1);
    const yesterday = getRelativeDate(-1);

    const insertAppointment = db.prepare(`
      INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, complaint, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertAppointment.run(1, 1, yesterday, '10:00', 'Genel kan tahlili ve tansiyon kontrolü', 'Tamamlandı');
    insertAppointment.run(2, 3, yesterday, '14:30', 'Göz kuruluğu ve bulanık görme şikayeti', 'Tamamlandı');
    insertAppointment.run(3, 2, today, '11:00', 'Rutin EKG ve efor değerlendirmesi', 'Bekliyor');
    insertAppointment.run(4, 1, today, '15:00', 'Boğaz ağrısı ve halsizlik', 'Bekliyor');
    insertAppointment.run(5, 4, tomorrow, '10:30', 'Sağ diz ağrısı ve spor yaralanması kontrolü', 'Bekliyor');
  }

  const noteCount = db.prepare('SELECT COUNT(*) AS count FROM medical_notes').get().count;
  if (noteCount === 0) {
    const insertNote = db.prepare(`
      INSERT INTO medical_notes (appointment_id, diagnosis, prescription, doctor_notes, recorded_by)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertNote.run(
      1,
      'Esansiyel Hipertansiyon (Kontrol Altında)',
      'Mevcut antihipertansif dozu devam, tuz kısıtlaması',
      'Tansiyon 125/80 ölçüldü. 3 ay sonra tekrar kontrol önerildi.',
      'Uzm. Dr. Ayşe Demir'
    );
    insertNote.run(
      2,
      'Alerjik Konjonktivit ve Göz Kuruluğu',
      'Suni gözyaşı damlası günde 4x1',
      'Ekran kullanımında 20-20-20 kuralı anlatıldı.',
      'Op. Dr. Zeynep Kaya'
    );
  }

  const feedbackCount = db.prepare('SELECT COUNT(*) AS count FROM feedbacks').get().count;
  if (feedbackCount === 0) {
    const insertFeedback = db.prepare(`
      INSERT INTO feedbacks (sender_name, sender_email, subject, rating, message, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertFeedback.run(
      'Ahmet Yıldırım',
      'ahmet.yildirim@ornek.com',
      'Randevu süreci çok hızlıydı',
      5,
      'Online randevu saatinde hiç beklemeden muayeneye alındım. Teşekkür ederim.',
      'İncelendi'
    );
    insertFeedback.run(
      'Fatma Çelik',
      'fatma.celik@ornek.com',
      'Bekleme alanı hakkında öneri',
      4,
      'Doktor ilgisi harikaydı, bekleme ekranı biraz daha büyük olabilir.',
      'Yeni'
    );
  }
}

module.exports = {
  db,
  dbPath,
  initializeDatabase
};
