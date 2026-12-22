// Alt bilgi alanini olusturur
export function renderFooter() {
  const container = document.getElementById('footer-root');
  if (!container) return;

  const year = new Date().getFullYear();
  container.innerHTML = `
    <footer class="py-3 mt-5">
      <div class="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
        <span>MedTrack Klinik Randevu ve Hasta Takip Sistemi</span>
        <span>&copy; ${year}</span>
      </div>
    </footer>
  `;
}
