const { AppError } = require('../middleware/errorHandler');

// Sunucu tarafı ortak girdi doğrulama fonksiyonları

function parseIdParam(rawId, label = 'Kayıt') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Geçersiz ${label} kimliği.`, 400);
  }
  return id;
}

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

function requireEmail(value) {
  const clean = typeof value === 'string' ? value.trim().toLowerCase() : '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(clean)) {
    throw new AppError('Geçerli bir e-posta adresi giriniz.', 400);
  }
  return clean;
}

function requirePhone(value) {
  const digits = typeof value === 'string' ? value.replace(/\D/g, '') : '';
  if (digits.length < 10 || digits.length > 11) {
    throw new AppError('Telefon numarası 10 veya 11 haneli rakamlardan oluşmalıdır.', 400);
  }
  return digits;
}

function requireIdentityNo(value) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!/^[1-9]\d{10}$/.test(clean)) {
    throw new AppError('TC Kimlik No 11 haneli olmalı ve 0 ile başlamamalıdır.', 400);
  }
  return clean;
}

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

function requireTime(value, fieldLabel = 'Saat') {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) {
    throw new AppError(`${fieldLabel} SS:DD formatında olmalıdır.`, 400);
  }
  return clean;
}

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
