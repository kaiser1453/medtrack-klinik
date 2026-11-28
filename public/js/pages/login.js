import { apiRequest, getAuthSession, saveAuthSession } from '../api/apiClient.js';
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

function updateSessionBanner() {
  const { user } = getAuthSession();
  if (user) {
    activeSessionBox.classList.remove('d-none');
    activeSessionBox.innerHTML = `
      <i class="bi bi-person-check-fill me-2"></i>
      Şu anda <strong>${escapeHtml(user.full_name)}</strong> (${escapeHtml(user.title)}) olarak oturumunuz açık.
    `;
  } else {
    activeSessionBox.classList.add('d-none');
  }
}

async function loadUsers() {
  try {
    const res = await apiRequest('/api/auth/users');
    usersTbody.innerHTML = res.data.map((u) => `
      <tr>
        <td>
          <div class="fw-semibold">${escapeHtml(u.full_name)}</div>
          <small class="text-secondary">${escapeHtml(u.title)}</small>
        </td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(u.role)}</span></td>
        <td><small>${escapeHtml(u.email)}</small></td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'danger');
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

  const ok = validateEmail(emailEl) & validateMinLength(passEl, 6, 'Şifre');
  if (!ok) return;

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
      window.location.href = '/index.html';
    }, 700);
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

  const ok =
    validateMinLength(nameEl, 3, 'Ad Soyad') &
    validateEmail(emailEl) &
    validateMinLength(titleEl, 2, 'Ünvan') &
    validateMinLength(passEl, 6, 'Şifre');

  if (!ok) return;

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
