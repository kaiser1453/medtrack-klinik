import { escapeHtml } from '../utils/validators.js';

/**
 * Bootstrap Toast bileşenini kullanarak kullanıcıya başarı/hata/bilgi mesajı gösterir.
 */
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-root');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-root';
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    container.style.zIndex = '1090';
    document.body.appendChild(container);
  }

  const palette = {
    success: { bg: 'text-bg-success', icon: 'bi-check-circle-fill', title: 'Başarılı' },
    danger: { bg: 'text-bg-danger', icon: 'bi-exclamation-triangle-fill', title: 'Hata' },
    warning: { bg: 'text-bg-warning', icon: 'bi-exclamation-circle-fill', title: 'Uyarı' },
    info: { bg: 'text-bg-info', icon: 'bi-info-circle-fill', title: 'Bilgi' }
  };
  const style = palette[type] || palette.info;

  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${style.bg} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.setAttribute('aria-live', 'assertive');
  toastEl.setAttribute('aria-atomic', 'true');

  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body d-flex align-items-center gap-2">
        <i class="bi ${style.icon}"></i>
        <span>${escapeHtml(message)}</span>
      </div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Kapat"></button>
    </div>
  `;

  container.appendChild(toastEl);
  const instance = new window.bootstrap.Toast(toastEl, { delay: 4000 });
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
  instance.show();
}
