import { escapeHtml } from '../utils/validators.js';

/**
 * Klinik özet sayıları için sade bilgi kutusu bileşeni.
 */
export function renderStatCard({ title, value, icon, textClass = 'text-primary' }) {
  return `
    <div class="col-6">
      <div class="mt-summary-tile h-100 d-flex justify-content-between align-items-center">
        <div>
          <div class="text-muted small">${escapeHtml(title)}</div>
          <div class="fs-4 fw-bold">${escapeHtml(value)}</div>
        </div>
        <i class="bi ${icon} fs-4 ${textClass}"></i>
      </div>
    </div>
  `;
}
