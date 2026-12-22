import { apiRequest, getAuthSession, isAuthenticated, saveAuthSession } from '../api/apiClient.js';
import {
  escapeHtml,
  resetFormValidation,
  validateEmail,
  validateMinLength
} from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { showToast } from '../components/toast.js';

renderNavbar('login');
renderFooter();

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const fillDemoBtn = document.getElementById('fill-demo-btn');
const activeSessionBox = document.getElementById('active-session-box');
const usersTbody = document.getElementById('users-table-body');

// Yalnızca site ici yonlendirme adreslerine izin ver
function getSafeRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return '/index.html';
}

function updateSessionBanner() {
  const { user } = getAuthSession();
  if (user) {
    activeSessionBox.classList.remove('d-none');
    activeSessionBox.innerHTML = `
      Şu anda <strong>${escapeHtml(user.full_name)}</strong> (${escapeHtml(user.title)}) olarak oturumunuz açık.
    `;
  } else {
    activeSessionBox.classList.add('d-none');
  }
}

async function loadUsers() {
  const { user } = getAuthSession();
  if (!isAuthenticated() || !user) {
    usersTbody.innerHTML = `
      <tr>
        <td colspan="3" class="text-muted text-center py-3 small">
          Kayıtlı personel listesini görmek için yönetici (admin) hesabıyla giriş yapın.
        </td>
      </tr>
    `;
    return;
  }

  if (user.role !== 'admin') {
    usersTbody.innerHTML = `
      <tr>
        <td colspan="3" class="text-muted text-center py-3 small">
          Personel listesi yalnızca yönetici (admin) yetkisine sahip hesaplara açıktır.
        </td>
      </tr>
    `;
    return;
  }

  try {
    const res = await apiRequest('/api/auth/users');
    usersTbody.innerHTML = res.data.map((u) => `
      <tr>
        <td>
          <div class="fw-semibold">${escapeHtml(u.full_name)}</div>
          <small class="text-muted">${escapeHtml(u.title)}</small>
        </td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(u.role)}</span></td>
        <td><small>${escapeHtml(u.email)}</small></td>
      </tr>
    `).join('');
  } catch (err) {
    usersTbody.innerHTML = `
      <tr>
        <td colspan="3" class="text-danger text-center py-3 small">${escapeHtml(err.message)}</td>
      </tr>
    `;
  }
}

fillDemoBtn.addEventListener('click', () => {
  document.getElementById('login-email').value = 'dr.ayse@medtrack.local';
  document.getElementById('login-password').value = 'Klinik2026!';
  resetFormValidation(loginForm);
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const emailEl = document.getElementById('login-email');
  const passEl = document.getElementById('login-password');

  const emailOk = validateEmail(emailEl);
  const passOk = validateMinLength(passEl, 6, 'Şifre');
  if (!emailOk || !passOk) return;

  try {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: emailEl.value.trim(),
        password: passEl.value
      })
    });
    saveAuthSession(res.data.token, res.data.user);
    showToast(`Hoş geldiniz, ${res.data.user.full_name}!`, 'success');
    renderNavbar('login');
    updateSessionBanner();
    setTimeout(() => {
      window.location.href = getSafeRedirectTarget();
    }, 600);
  } catch (err) {
    showToast(err.message, 'danger');
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nameEl = document.getElementById('reg-name');
  const emailEl = document.getElementById('reg-email');
  const titleEl = document.getElementById('reg-title');
  const passEl = document.getElementById('reg-password');
  const roleEl = document.getElementById('reg-role');

  const nameOk = validateMinLength(nameEl, 3, 'Ad Soyad');
  const emailOk = validateEmail(emailEl);
  const titleOk = validateMinLength(titleEl, 2, 'Ünvan');
  const passOk = validateMinLength(passEl, 6, 'Şifre');
  if (!nameOk || !emailOk || !titleOk || !passOk) return;

  try {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name: nameEl.value.trim(),
        email: emailEl.value.trim(),
        role: roleEl.value,
        title: titleEl.value.trim(),
        password: passEl.value
      })
    });
    saveAuthSession(res.data.token, res.data.user);
    showToast(res.message, 'success');
    registerForm.reset();
    resetFormValidation(registerForm);
    renderNavbar('login');
    updateSessionBanner();
    loadUsers();
  } catch (err) {
    showToast(err.message, 'danger');
  }
});

updateSessionBanner();
loadUsers();
