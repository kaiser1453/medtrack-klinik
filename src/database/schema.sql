-- MedTrack Klinik Randevu ve Hasta Takip Sistemi
-- SQLite Veritabanı Şeması

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'personel' CHECK (role IN ('admin', 'doktor', 'personel')),
  title TEXT NOT NULL DEFAULT 'Klinik Personeli',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS doctors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  department TEXT NOT NULL,
  room_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  working_hours TEXT NOT NULL DEFAULT '09:00 - 17:00',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  identity_no TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  blood_type TEXT NOT NULL,
  chronic_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL,
  doctor_id INTEGER NOT NULL,
  appointment_date TEXT NOT NULL,
  appointment_time TEXT NOT NULL,
  complaint TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Bekliyor' CHECK (status IN ('Bekliyor', 'Tamamlandı', 'İptal')),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS medical_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL,
  diagnosis TEXT NOT NULL,
  prescription TEXT NOT NULL,
  doctor_notes TEXT NOT NULL DEFAULT '',
  recorded_by TEXT NOT NULL DEFAULT 'Klinik Sistemi',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS feedbacks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Yeni' CHECK (status IN ('Yeni', 'İncelendi')),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
