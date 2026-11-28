const { AppError } = require('../middleware/errorHandler');

/**
 * URL parametresinden pozitif tamsayı ID okur; geçersizse 400 fırlatır.
 */
function parseIdParam(rawId, label = 'Kayıt') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Geçersiz ${label} kimliği.`, 400);
  }
  return id;
}

/**
 * Metin alanını kırpar ve boş olup olmadığını kontrol eder.
 */
function requireText(value, fieldLabel, minLen = 2, maxLen = 200) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (clean.length < minLen) {
    throw new AppError(`${fieldLabel} en az ${minLen} karakter olmalıdır.`, 400);
  }
  if (clean.length > maxLen) {
    throw new AppError(`${fieldLabel} en fazla ${maxLen} karakter olabilir.`, 400);
  }
  return clean;
}

/**
 * E-posta biçimini doğrular.
 */
function requireEmail(value) {
  const clean = typeof value === 'string' ? value.trim().toLowerCase() : '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(clean)) {
    throw new AppError('Geçerli bir e-posta adresi giriniz.', 400);
  }
  return clean;
}

/**
 * Türkiye telefon biçimini (10-11 rakam) doğrular.
 */
function requirePhone(value) {
  const digits = typeof value === 'string' ? value.replace(/\D/g, '') : '';
  if (digits.length < 10 || digits.length > 11) {
    throw new AppError('Telefon numarası 10 veya 11 haneli rakamlardan oluşmalıdır.', 400);
  }
  return digits;
}

/**
 * 11 haneli TC Kimlik Numarası doğrulaması yapar.
 */
function requireIdentityNo(value) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!/^[1-9]\d{10}$/.test(clean)) {
    throw new AppError('TC Kimlik No 11 haneli olmalı ve 0 ile başlamamalıdır.', 400);
  }
  return clean;
}

/**
 * YYYY-MM-DD biçiminde geçerli tarih doğrular.
 */
function requireDate(value, fieldLabel = 'Tarih') {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    throw new AppError(`${fieldLabel} YYYY-AA-GG formatında olmalıdır.`, 400);
  }
  const parsed = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Geçersiz ${fieldLabel.toLowerCase()}.`, 400);
  }
  return clean;
}

/**
 * HH:MM biçiminde saat doğrular.
 */
function requireTime(value, fieldLabel = 'Saat') {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) {
    throw new AppError(`${fieldLabel} SS:DD formatında olmalıdır.`, 400);
  }
  return clean;
}

/**
 * Değerin izin verilen listede olup olmadığını kontrol eder.
 */
function requireEnum(value, allowedList, fieldLabel) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!allowedList.includes(clean)) {
    throw new AppError(`${fieldLabel} için geçersiz seçim: ${clean || 'boş'}`, 400);
  }
  return clean;
}

module.exports = {
  parseIdParam,
  requireText,
  requireEmail,
  requirePhone,
  requireIdentityNo,
  requireDate,
  requireTime,
  requireEnum
};
