import { apiRequest } from '../api/apiClient.js';
import {
  escapeHtml,
  resetFormValidation,
  validateEmail,
  validateMinLength
} from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { renderStatusBadge } from '../components/statusBadge.js';
import { showToast } from '../components/toast.js';
import { askConfirmation } from '../components/confirmModal.js';

renderNavbar('feedback');
renderFooter();

const form = document.getElementById('feedback-form');
const listEl = document.getElementById('feedback-list');
const countBadge = document.getElementById('fb-count');

let feedbackCache = [];

async function loadFeedbacks() {
  try {
    const res = await apiRequest('/api/feedbacks');
    feedbackCache = res.data;
    countBadge.textContent = `${feedbackCache.length} mesaj`;
    renderFeedbackList();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

function renderStars(rating) {
  const full = '★'.repeat(rating);
  const empty = '☆'.repeat(5 - rating);
  return `<span class="mt-rating-stars" aria-label="${rating} üzerinden 5">${full}${empty}</span>`;
}

function renderFeedbackList() {
  if (feedbackCache.length === 0) {
    listEl.innerHTML = `
      <div class="mt-empty-state border rounded-3">
        <i class="bi bi-chat-dots fs-3 d-block mb-2"></i>
        Henüz geri bildirim gönderilmemiş.
      </div>
    `;
    return;
  }

  listEl.innerHTML = feedbackCache.map((fb) => `
    <article class="border rounded-3 p-3 bg-white">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
        <div>
          <h3 class="h6 fw-bold mb-0">${escapeHtml(fb.subject)}</h3>
          <small class="text-secondary">
            ${escapeHtml(fb.sender_name)} &bull; ${escapeHtml(fb.sender_email)}
          </small>
        </div>
        <div class="d-flex align-items-center gap-2">
          ${renderStars(fb.rating)}
          ${renderStatusBadge(fb.status)}
        </div>
      </div>
      <p class="small mb-2">${escapeHtml(fb.message)}</p>
      <div class="d-flex justify-content-between align-items-center">
        <small class="text-muted">${escapeHtml(fb.created_at)}</small>
        <div class="d-flex gap-1">
          ${fb.status === 'Yeni' ? `
            <button type="button" class="btn btn-sm btn-outline-success" data-action="review" data-id="${fb.id}">
              <i class="bi bi-check2 me-1"></i>İncelendi
            </button>
          ` : ''}
          <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${fb.id}" title="Sil">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
    </article>
  `).join('');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nameEl = document.getElementById('fb-name');
  const emailEl = document.getElementById('fb-email');
  const subjectEl = document.getElementById('fb-subject');
  const ratingEl = document.getElementById('fb-rating');
  const messageEl = document.getElementById('fb-message');

  const valid =
    validateMinLength(nameEl, 2, 'Ad Soyad') &
    validateEmail(emailEl) &
    validateMinLength(subjectEl, 3, 'Konu') &
    validateMinLength(messageEl, 10, 'Mesaj');

  if (!valid) return;

  try {
    const res = await apiRequest('/api/feedbacks', {
      method: 'POST',
      body: JSON.stringify({
        sender_name: nameEl.value.trim(),
        sender_email: emailEl.value.trim(),
        subject: subjectEl.value.trim(),
        rating: Number(ratingEl.value),
        message: messageEl.value.trim()
      })
    });
    showToast(res.message, 'success');
    form.reset();
    resetFormValidation(form);
    loadFeedbacks();
  } catch (err) {
    showToast(err.message, 'danger');
  }
});

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;

  if (action === 'review') {
    try {
      const res = await apiRequest(`/api/feedbacks/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'İncelendi' })
      });
      showToast(res.message, 'success');
      loadFeedbacks();
    } catch (err) {
      showToast(err.message, 'danger');
    }
    return;
  }

  if (action === 'delete') {
    const confirmed = await askConfirmation({
      title: 'Geri Bildirimi Sil',
      message: 'Bu geri bildirim mesajını kalıcı olarak silmek istiyor musunuz?',
      confirmText: 'Evet, Sil'
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/feedbacks/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      loadFeedbacks();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
});

loadFeedbacks();
