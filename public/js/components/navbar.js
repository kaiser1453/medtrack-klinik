import { getAuthSession, clearAuthSession } from '../api/apiClient.js';
import { escapeHtml } from '../utils/validators.js';

const NAV_ITEMS = [
  { href: '/index.html', label: 'Ana Sayfa', icon: 'bi-house-door', key: 'home' },
  { href: '/appointments.html', label: 'Randevular', icon: 'bi-calendar-check', key: 'appointments' },
  { href: '/patients.html', label: 'Hastalar', icon: 'bi-people', key: 'patients' },
  { href: '/doctors.html', label: 'Doktorlar', icon: 'bi-person-badge', key: 'doctors' },
  { href: '/medical-notes.html', label: 'Muayene Notları', icon: 'bi-journal-medical', key: 'notes' },
  { href: '/contact-feedback.html', label: 'İletişim', icon: 'bi-envelope', key: 'feedback' }
];

/**
 * Tüm sayfalarda ortak üst bilgi şeridi ve navigasyon menüsü bileşeni.
 */
export function renderNavbar(activeKey) {
  const container = document.getElementById('navbar-root');
  if (!container) return;

  const { user } = getAuthSession();

  const linksHtml = NAV_ITEMS.map((item) => {
    const activeClass = item.key === activeKey ? 'active' : '';
    return `
      <li class="nav-item">
        <a class="nav-link ${activeClass}" href="${item.href}">
          <i class="bi ${item.icon} me-1"></i>${item.label}
        </a>
      </li>
    `;
  }).join('');

  const authSection = user
    ? `
      <div class="d-flex align-items-center gap-2">
        <span class="text-white small">
          <i class="bi bi-person-circle me-1"></i>${escapeHtml(user.full_name)}
        </span>
        <button id="nav-logout-btn" type="button" class="btn btn-outline-light btn-sm">
          Çıkış Yap
        </button>
      </div>
    `
    : `
      <a class="btn btn-light btn-sm fw-semibold ${activeKey === 'login' ? 'active' : ''}" href="/login.html">
        <i class="bi bi-box-arrow-in-right me-1"></i>Personel Girişi
      </a>
    `;

  container.innerHTML = `
    <div class="mt-topbar py-1 d-none d-md-block">
      <div class="container d-flex justify-content-between align-items-center">
        <span><i class="bi bi-clock me-1"></i>Çalışma Saatleri: Hafta İçi 08:30 - 18:00</span>
        <span><i class="bi bi-telephone me-1"></i>Danışma: (0212) 555 01 99 &bull; Merkez Polikliniği</span>
      </div>
    </div>
    <nav class="navbar navbar-expand-lg navbar-dark mt-navbar">
      <div class="container">
        <a class="navbar-brand fw-bold d-flex align-items-center gap-2" href="/index.html">
          <i class="bi bi-plus-square-fill text-info"></i>
          <span>MedTrack Poliklinik</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNavbar"
          aria-controls="mainNavbar" aria-expanded="false" aria-label="Menüyü Aç">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="mainNavbar">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1">
            ${linksHtml}
          </ul>
          <div class="d-flex align-items-center mt-2 mt-lg-0">
            ${authSection}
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
