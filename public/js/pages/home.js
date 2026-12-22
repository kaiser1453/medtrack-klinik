import { apiRequest, buildLoginUrl, isAuthenticated } from '../api/apiClient.js';
import { escapeHtml } from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { renderStatCard } from '../components/statCard.js';
import { renderStatusBadge } from '../components/statusBadge.js';
import { showToast } from '../components/toast.js';

renderNavbar('home');
renderFooter();

const statsGrid = document.getElementById('stats-grid');
const tbody = document.getElementById('home-appointments-body');
const resultsCount = document.getElementById('results-count');
const searchForm = document.getElementById('quick-search-form');
const resetBtn = document.getElementById('reset-search-btn');
const departmentSelect = document.getElementById('search-department');
const doctorsSummaryBody = document.getElementById('doctors-summary-body');

async function loadMetaAndDoctors() {
  try {
    const [metaRes, doctorsRes] = await Promise.all([
      apiRequest('/api/meta'),
      apiRequest('/api/doctors?activeOnly=true')
    ]);

    metaRes.data.departments.forEach((dept) => {
      departmentSelect.add(new Option(dept, dept));
    });

    const activeDoctors = doctorsRes.data;
    if (activeDoctors.length === 0) {
      doctorsSummaryBody.innerHTML = `
        <tr>
          <td colspan="4" class="empty-box">Aktif doktor kaydı bulunmuyor.</td>
        </tr>
      `;
      return;
    }

    doctorsSummaryBody.innerHTML = activeDoctors.map((d) => `
      <tr>
        <td>${escapeHtml(d.full_name)}</td>
        <td>${escapeHtml(d.department)}</td>
        <td>${escapeHtml(d.room_number)}</td>
        <td>${escapeHtml(d.working_hours)}</td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadStats() {
  try {
    const res = await apiRequest('/api/appointments/stats');
    const s = res.data;
    statsGrid.innerHTML = [
      renderStatCard({ title: 'Kayıtlı Hasta', value: s.totalPatients }),
      renderStatCard({ title: 'Aktif Doktor', value: s.activeDoctors }),
      renderStatCard({ title: 'Bugünkü Randevu', value: s.todayAppointments }),
      renderStatCard({ title: 'Bekleyen İşlem', value: s.pendingAppointments })
    ].join('');
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadAppointments() {
  if (!isAuthenticated()) {
    resultsCount.textContent = 'Giriş Gerekli';
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-box">
          <div class="mb-2">Randevu detaylarını görmek ve arama yapmak için personel girişi yapmalısınız.</div>
          <a href="${buildLoginUrl('/index.html')}" class="btn btn-primary btn-sm">Personel Girişi Yap</a>
        </td>
      </tr>
    `;
    return;
  }

  const params = new URLSearchParams();
  const keyword = document.getElementById('search-keyword').value.trim();
  const department = departmentSelect.value;
  const date = document.getElementById('search-date').value;
  const status = document.getElementById('search-status').value;

  if (keyword) params.set('search', keyword);
  if (department) params.set('department', department);
  if (date) params.set('date', date);
  if (status) params.set('status', status);

  try {
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiRequest(`/api/appointments${query}`);
    const list = res.data;
    resultsCount.textContent = `${list.length} kayıt`;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-box">Arama kriterlerine uygun randevu bulunamadı.</td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map((item) => `
      <tr>
        <td class="text-nowrap">
          <div class="fw-semibold">${escapeHtml(item.appointment_date)}</div>
          <small class="text-muted">${escapeHtml(item.appointment_time)}</small>
        </td>
        <td>
          <div class="fw-semibold">${escapeHtml(item.patient_name)}</div>
          <small class="text-muted">${escapeHtml(item.patient_phone)}</small>
        </td>
        <td>
          <div>${escapeHtml(item.doctor_name)}</div>
          <small class="text-muted">${escapeHtml(item.doctor_department)} - Oda ${escapeHtml(item.doctor_room)}</small>
        </td>
        <td><span class="small">${escapeHtml(item.complaint)}</span></td>
        <td>${renderStatusBadge(item.status)}</td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!isAuthenticated()) {
    showToast('Randevu sorgulamak için önce personel girişi yapın.', 'warning');
  }
  loadAppointments();
});

resetBtn.addEventListener('click', () => {
  searchForm.reset();
  loadAppointments();
});

Promise.all([loadMetaAndDoctors(), loadStats(), loadAppointments()]);
