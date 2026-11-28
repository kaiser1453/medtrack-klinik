import { escapeHtml } from '../utils/validators.js';

/**
 * Silme veya kritik işlemler için tekrar kullanılabilir Bootstrap onay modalı bileşeni.
 */
export function askConfirmation({ title, message, confirmText = 'Evet, Onayla', variant = 'danger' }) {
  return new Promise((resolve) => {
    const existing = document.getElementById('mt-confirm-modal');
    if (existing) existing.remove();

    const modalEl = document.createElement('div');
    modalEl.id = 'mt-confirm-modal';
    modalEl.className = 'modal fade';
    modalEl.tabIndex = -1;
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">${escapeHtml(title)}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Kapat"></button>
          </div>
          <div class="modal-body">
            <p class="mb-0 text-secondary">${escapeHtml(message)}</p>
          </div>
          <div class="modal-footer border-0">
            <button type="button" class="btn btn-light" data-bs-dismiss="modal">Vazgeç</button>
            <button type="button" id="mt-confirm-ok" class="btn btn-${variant}">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modalEl);
    const modal = new window.bootstrap.Modal(modalEl);
    let settled = false;

    modalEl.querySelector('#mt-confirm-ok').addEventListener('click', () => {
      settled = true;
      modal.hide();
      resolve(true);
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
      if (!settled) resolve(false);
      modalEl.remove();
    });

    modal.show();
  });
}
