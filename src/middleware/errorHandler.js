// Ozel hata sinifi ve merkezi Express hata yakalama katmani

class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

// Tanimsiz API adresleri icin 404 uretir
function notFoundHandler(req, res, next) {
  next(new AppError(`İstenen uç nokta bulunamadı: ${req.method} ${req.originalUrl}`, 404));
}

// Tum hatalari standart JSON cevabina donusturur
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Sunucu tarafında beklenmeyen bir hata oluştu.';

  const errMsg = String((err && err.message) || '');

  // SQLite benzersizlik ve yabanci anahtar hatalari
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
      statusCode
    }
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};
