/**
 * Özel uygulama hata sınıfı ve merkezi Express hata yakalama katmanı.
 */

class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Olmayan API rotaları için 404 hatası üretir.
 */
function notFoundHandler(req, res, next) {
  next(new AppError(`İstenen uç nokta bulunamadı: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Tüm senkron ve yönlendirilen hataları standart JSON formatına çevirir.
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Sunucu tarafında beklenmeyen bir hata oluştu.';

  const errMsg = String((err && err.message) || '');

  // SQLite benzersizlik ve yabancı anahtar hatalarını anlamlı mesajlara dönüştür
  if ((err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') || errMsg.includes('UNIQUE constraint failed')) {
    statusCode = 409;
    message = 'Bu kayıt benzersiz olmalıdır; aynı değerle başka bir kayıt zaten mevcut.';
  } else if ((err && err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') || errMsg.includes('FOREIGN KEY constraint failed')) {
    statusCode = 400;
    message = 'İlişkili kayıt bulunamadı veya başka bir kayıt tarafından kullanılıyor.';
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Gönderilen JSON verisi geçersiz biçimde.';
  }

  if (statusCode >= 500) {
    console.error('[MedTrack Hata]', err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      statusCode,
      details: err.details || null
    }
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};
