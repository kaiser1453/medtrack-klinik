// API istekleri ve oturum bilgisi yonetimi

const TOKEN_STORAGE_KEY = 'medtrack_token';
const USER_STORAGE_KEY = 'medtrack_user';

export function getAuthSession() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  let user = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser);
    } catch {
      user = null;
    }
  }
  return { token, user };
}

export function isAuthenticated() {
  return Boolean(getAuthSession().token);
}

export function buildLoginUrl(nextPath = window.location.pathname) {
  return `/login.html?next=${encodeURIComponent(nextPath)}`;
}

export function saveAuthSession(token, user) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

// Giris yapilmamissa sayfa icerigini gizler ve giris karti gosterir
export function enforcePageAuth(message = 'Bu sayfadaki kayıtları görüntülemek ve işlem yapmak için personel girişi yapmalısınız.') {
  if (isAuthenticated()) {
    return true;
  }
  const mainEl = document.querySelector('main');
  if (!mainEl) return false;

  const loginUrl = buildLoginUrl(window.location.pathname);
  const children = Array.from(mainEl.children);
  children.forEach((child, index) => {
    if (index > 0) child.classList.add('d-none');
  });

  const gateCard = document.createElement('div');
  gateCard.className = 'card border-primary';
  gateCard.innerHTML = `
    <div class="card-body d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
      <div>
        <h2 class="h5 mb-1">Personel Oturumu Gerekli</h2>
        <p class="text-muted mb-0">${message}</p>
      </div>
      <a href="${loginUrl}" class="btn btn-primary text-nowrap">Personel Girişi Yap</a>
    </div>
  `;
  mainEl.appendChild(gateCard);
  return false;
}

// Sunucuya JSON istegi gonderir ve hata varsa Error firlatir
export async function apiRequest(endpoint, options = {}) {
  const { token } = getAuthSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(endpoint, {
      ...options,
      headers
    });
  } catch {
    throw new Error('Sunucuya bağlanılamadı. Lütfen sunucunun çalıştığından emin olun.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  // Token suresi dolmussa yerel oturumu temizle
  if (response.status === 401 && endpoint !== '/api/auth/login' && endpoint !== '/api/auth/register') {
    clearAuthSession();
  }

  if (!response.ok || (payload && payload.success === false)) {
    const serverMsg = payload && payload.error && payload.error.message
      ? payload.error.message
      : `İşlem başarısız oldu (HTTP ${response.status}).`;
    throw new Error(serverMsg);
  }

  return payload;
}
