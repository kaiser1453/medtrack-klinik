import { apiRequest } from '../api/apiClient.js';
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
const departmentsList = document.getElementById('departments-list');

async function loadMetaAndDoctors() {
  try {
    const [metaRes, doctorsRes] = await Promise.all([
      apiRequest('/api/meta'),
      apiRequest('/api/doctors?activeOnly=true')
    ]);

    metaRes.data.departments.forEach((dept) => {
      const option = document.createElement('option');
      option.value = dept;
      option.textContent = dept;
      departmentSelect.appendChild(option);
    });

    const activeDoctors = doctorsRes.data;
    if (activeDoctors.length === 0) {
      departmentsList.innerHTML = '<li class="list-group-item text-muted">Aktif doktor kaydı bulunmuyor.</li>';
      return;
    }

    departmentsList.innerHTML = activeDoctors.map((d) => `
      <li class="list-group-item d-flex justify-content-between align-items-center">
        <div>
          <div class="fw-semibold">${escapeHtml(d.department)}</div>
          <small class="text-muted">${escapeHtml(d.full_name)}</small>
        </div>
        <span class="badge bg-light text-dark border">Oda ${escapeHtml(d.room_number)}</span>
      </li>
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
      renderStatCard({
        title: 'Kayıtlı Hasta',
        value: s.totalPatients,
        icon: 'bi-people',
        textClass: 'text-primary'
      }),
      renderStatCard({
        title: 'Aktif Doktor',
        value: s.activeDoctors,
        icon: 'bi-person-badge',
        textClass: 'text-success'
      }),
      renderStatCard({
        title: 'Bugünkü Randevu',
        value: s.todayAppointments,
        icon: 'bi-calendar-event',
        textClass: 'text-info'
      }),
      renderStatCard({
        title: 'Bekleyen İşlem',
        value: s.pendingAppointments,
        icon: 'bi-hourglass-split',
        textClass: 'text-warning'
      })
    ].join('');
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadAppointments() {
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
          <td colspan="5" class="mt-empty-state">
            Arama kriterlerine uygun randevu bulunamadı.
          </td>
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
          <small class="text-muted">${escapeHtml(item.doctor_department)} &bull; Oda ${escapeHtml(item.doctor_room)}</small>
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
  loadAppointments();
});

resetBtn.addEventListener('click', () => {
  searchForm.reset();
  loadAppointments();
});

Promise.all([loadMetaAndDoctors(), loadStats(), loadAppointments()]);
