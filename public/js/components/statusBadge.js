import { escapeHtml } from '../utils/validators.js';

// Durum metnine gore Bootstrap rozeti dondurur
export function renderStatusBadge(status) {
  const colorMap = {
    Bekliyor: 'bg-warning text-dark',
    Tamamlandı: 'bg-success',
    İptal: 'bg-danger',
    Yeni: 'bg-primary',
    İncelendi: 'bg-secondary'
  };

  const badgeClass = colorMap[status] || 'bg-secondary';
  return `<span class="badge ${badgeClass}">${escapeHtml(status)}</span>`;
}
