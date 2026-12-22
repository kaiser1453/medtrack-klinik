import { escapeHtml } from '../utils/validators.js';

// Silme işlemleri için onay penceresi açar
export function askConfirmation({ title, message }) {
  return new Promise((resolve) => {
    const oldModal = document.getElementById('confirm-modal');
    if (oldModal) oldModal.remove();

    const modalEl = document.createElement('div');
    modalEl.id = 'confirm-modal';
    modalEl.className = 'modal fade';
    modalEl.tabIndex = -1;
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">${escapeHtml(title)}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Kapat"></button>
          </div>
          <div class="modal-body">
            <p class="mb-0">${escapeHtml(message)}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Vazgeç</button>
            <button type="button" id="confirm-ok-btn" class="btn btn-danger">Sil</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modalEl);
    const modal = new window.bootstrap.Modal(modalEl);
    let confirmed = false;

    modalEl.querySelector('#confirm-ok-btn').addEventListener('click', () => {
      confirmed = true;
      modal.hide();
      resolve(true);
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
      if (!confirmed) resolve(false);
      modalEl.remove();
    });

    modal.show();
  });
}
