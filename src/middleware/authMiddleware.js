const crypto = require('crypto');
const { TOKEN_SECRET, TOKEN_TTL_MS } = require('../config/constants');
const { AppError } = require('./errorHandler');

// Kullanıcı bilgisi ve son kullanma süresi ile HMAC-SHA256 imzalı token üretir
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

// Gelen token imzasını ve süresini kontrol eder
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

// İstek başlığında geçerli token varsa req.user bilgisini doldurur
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

// Giriş yapmamış istekleri 401 ile durdurur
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

// Yalnızca admin rolündeki kullanıcılara izin verir
function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new AppError('Bu işlem için oturum açmanız gerekiyor.', 401));
  }
  if (req.user.role !== 'admin') {
    return next(new AppError('Bu işlemi gerçekleştirmek için yönetici yetkisi gerekiyor.', 403));
  }
  next();
}

module.exports = {
  signToken,
  verifyToken,
  optionalAuth,
  requireAuth,
  requireAdmin
};
