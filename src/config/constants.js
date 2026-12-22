const crypto = require('crypto');

// Uygulama genelinde kullanılan sabit değerler ve listeler

const PORT = process.env.PORT || 3000;

// Ortam değişkeni yoksa üretimde rastgele, yerelde sabit geliştirme anahtarı kullanır
const TOKEN_SECRET = process.env.TOKEN_SECRET || (
  process.env.NODE_ENV === 'production'
    ? crypto.randomBytes(32).toString('hex')
    : 'medtrack-local-dev-secret-2026'
);

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 saat

const DEPARTMENTS = [
  'Dahiliye',
  'Kardiyoloji',
  'Göz Hastalıkları',
  'Ortopedi',
  'Pediatri',
  'Dermatoloji',
  'Kulak Burun Boğaz'
];

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'];

const APPOINTMENT_STATUSES = ['Bekliyor', 'Tamamlandı', 'İptal'];

const FEEDBACK_STATUSES = ['Yeni', 'İncelendi'];

const USER_ROLES = ['admin', 'doktor', 'personel'];

// Kayıt formundan yalnızca doktor veya personel hesabı açılabilir
const REGISTERABLE_ROLES = ['doktor', 'personel'];

module.exports = {
  PORT,
  TOKEN_SECRET,
  TOKEN_TTL_MS,
  DEPARTMENTS,
  BLOOD_TYPES,
  APPOINTMENT_STATUSES,
  FEEDBACK_STATUSES,
  USER_ROLES,
  REGISTERABLE_ROLES
};
