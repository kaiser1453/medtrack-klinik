import { escapeHtml } from '../utils/validators.js';

// Ana sayfadaki özet sayı kutularını oluşturur
export function renderStatCard({ title, value }) {
  return `
    <div class="col-6 col-md-3">
      <div class="card text-center h-100">
        <div class="card-body py-3">
          <div class="text-muted small">${escapeHtml(title)}</div>
          <div class="fs-4 fw-bold mt-1">${escapeHtml(value)}</div>
        </div>
      </div>
    </div>
  `;
}
