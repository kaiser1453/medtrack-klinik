const crypto = require('crypto');
const { TOKEN_SECRET, TOKEN_TTL_MS } = require('../config/constants');
const { AppError } = require('./errorHandler');

/**
 * Kullanıcı bilgileri için HMAC-SHA256 imzalı oturum anahtarı oluşturur.
 */
function signToken(payload) {
  const tokenData = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encodedPayload = Buffer.from(JSON.stringify(tokenData), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

/**
 * Gelen oturum anahtarını doğrular ve payload nesnesini döner.
 */
function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [encodedPayload, providedSignature] = token.split('.');
  const expectedSignature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSignature);
  const sigBufB = Buffer.from(expectedSignature);
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

/**
 * İstek başlığındaki Bearer token'ı okur ve geçerliyse req.user alanını doldurur.
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const user = verifyToken(token);
    if (user) {
      req.user = user;
    }
  }
  next();
}

/**
 * Oturum açmış kullanıcı zorunluluğu getirir.
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next(new AppError('Bu işlem için personel oturumu açmanız gerekiyor.', 401));
  }
  const token = authHeader.slice(7).trim();
  const user = verifyToken(token);
  if (!user) {
    return next(new AppError('Oturumunuz geçersiz veya süresi dolmuş. Lütfen tekrar giriş yapın.', 401));
  }
  req.user = user;
  next();
}

/**
 * Yalnızca belirli rollere sahip kullanıcılara erişim izni verir.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Bu işlem için oturum açmanız gerekiyor.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Bu işlemi gerçekleştirmek için yetkiniz bulunmuyor.', 403));
    }
    next();
  };
}

module.exports = {
  signToken,
  verifyToken,
  optionalAuth,
  requireAuth,
  requireRole
};
