import { escapeHtml } from '../utils/validators.js';

// Sağ alt köşede kısa süreli bildirim gösterir
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-root');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-root';
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    document.body.appendChild(container);
  }

  const colorMap = {
    success: 'text-bg-success',
    danger: 'text-bg-danger',
    warning: 'text-bg-warning',
    info: 'text-bg-info'
  };
  const bgClass = colorMap[type] || 'text-bg-info';

  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${bgClass} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Kapat"></button>
    </div>
  `;

  container.appendChild(toastEl);
  const instance = new window.bootstrap.Toast(toastEl, { delay: 3500 });
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
  instance.show();
}
