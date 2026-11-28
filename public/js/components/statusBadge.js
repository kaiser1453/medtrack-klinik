import { escapeHtml } from '../utils/validators.js';

/**
 * Randevu ve geri bildirim durumlarını standart Bootstrap rozetlerine dönüştüren bileşen.
 */
export function renderStatusBadge(status) {
  const map = {
    Bekliyor: 'bg-warning text-dark',
    Tamamlandı: 'bg-success',
    İptal: 'bg-danger',
    Yeni: 'bg-primary',
    İncelendi: 'bg-secondary'
  };

  const classes = map[status] || 'bg-light text-dark border';
  return `<span class="badge ${classes}">${escapeHtml(status)}</span>`;
}
