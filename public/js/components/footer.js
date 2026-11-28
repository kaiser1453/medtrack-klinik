/**
 * Tüm sayfalarda kullanılan ortak alt bilgi (Footer) bileşeni.
 */
export function renderFooter() {
  const container = document.getElementById('footer-root');
  if (!container) return;

  const year = new Date().getFullYear();
  container.innerHTML = `
    <footer class="mt-footer py-3 mt-5">
      <div class="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
        <span>MedTrack Poliklinik &mdash; Randevu ve Hasta Takip Sistemi</span>
        <span class="small opacity-75">Merkez Mah. Sağlık Cad. No: 14 &bull; &copy; ${year}</span>
      </div>
    </footer>
  `;
}
