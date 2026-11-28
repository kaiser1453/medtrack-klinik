/**
 * Sunucu REST API ile iletişim kuran merkezi istemci katmanı.
 */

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

export function saveAuthSession(token, user) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

/**
 * Standart JSON API isteği gönderir; hata durumunda anlamlı Error fırlatır.
 */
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

  if (!response.ok || (payload && payload.success === false)) {
    const serverMsg = payload && payload.error && payload.error.message
      ? payload.error.message
      : `İşlem başarısız oldu (HTTP ${response.status}).`;
    throw new Error(serverMsg);
  }

  return payload;
}
