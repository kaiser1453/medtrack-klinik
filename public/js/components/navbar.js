import { getAuthSession, clearAuthSession } from '../api/apiClient.js';
import { escapeHtml } from '../utils/validators.js';

const NAV_ITEMS = [
  { href: '/index.html', label: 'Ana Sayfa', key: 'home' },
  { href: '/appointments.html', label: 'Randevular', key: 'appointments' },
  { href: '/patients.html', label: 'Hastalar', key: 'patients' },
  { href: '/doctors.html', label: 'Doktorlar', key: 'doctors' },
  { href: '/medical-notes.html', label: 'Muayene Notları', key: 'notes' },
  { href: '/contact-feedback.html', label: 'İletişim', key: 'feedback' }
];

// Üst menüyü tüm sayfalarda aynı şekilde oluşturur
export function renderNavbar(activeKey) {
  const container = document.getElementById('navbar-root');
  if (!container) return;

  const { user } = getAuthSession();

  const linksHtml = NAV_ITEMS.map((item) => {
    const activeClass = item.key === activeKey ? 'active' : '';
    return `
      <li class="nav-item">
        <a class="nav-link ${activeClass}" href="${item.href}">${item.label}</a>
      </li>
    `;
  }).join('');

  const authHtml = user
    ? `
      <div class="d-flex align-items-center gap-2">
        <span class="text-white small">${escapeHtml(user.full_name)}</span>
        <button id="nav-logout-btn" type="button" class="btn btn-outline-light btn-sm">Çıkış</button>
      </div>
    `
    : `<a class="btn btn-light btn-sm" href="/login.html">Personel Girişi</a>`;

  container.innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-dark bg-primary">
      <div class="container">
        <a class="navbar-brand fw-semibold" href="/index.html">MedTrack Klinik</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNavbar"
          aria-controls="mainNavbar" aria-expanded="false" aria-label="Menüyü Aç">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="mainNavbar">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            ${linksHtml}
          </ul>
          <div class="d-flex align-items-center">
            ${authHtml}
          </div>
        </div>
      </div>
    </nav>
  `;

  const logoutBtn = document.getElementById('nav-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearAuthSession();
      window.location.href = '/login.html';
    });
  }
}
