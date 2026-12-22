import { apiRequest, buildLoginUrl, isAuthenticated } from '../api/apiClient.js';
import {
  escapeHtml,
  resetFormValidation,
  validateMinLength,
  validatePhone,
  validateRequiredSelect
} from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { askConfirmation } from '../components/confirmModal.js';

renderNavbar('doctors');
renderFooter();

const form = document.getElementById('doctor-form');
const formTitle = document.getElementById('doctor-form-title');
const submitBtn = document.getElementById('doctor-submit-btn');
const cancelBtn = document.getElementById('doctor-cancel-btn');
const doctorIdInput = document.getElementById('doctor-id');
const deptSelect = document.getElementById('doctor-department');
const filterDeptSelect = document.getElementById('doc-filter-dept');
const filterForm = document.getElementById('doctor-filter-form');
const tbody = document.getElementById('doctors-table-body');

let doctorsCache = [];
const authed = isAuthenticated();

function applyDoctorWriteGuard() {
  if (authed) return;
  const notice = document.createElement('div');
  notice.className = 'alert alert-warning small mb-3';
  notice.innerHTML = `
    Doktor eklemek, düzenlemek veya silmek için <a href="${buildLoginUrl('/doctors.html')}" class="alert-link">personel girişi</a> yapmalısınız.
  `;
  form.parentElement.insertBefore(notice, form);
  form.querySelectorAll('input, select, button').forEach((el) => {
    el.disabled = true;
  });
}

async function loadDepartments() {
  try {
    const res = await apiRequest('/api/meta');
    res.data.departments.forEach((dept) => {
      deptSelect.add(new Option(dept, dept));
      filterDeptSelect.add(new Option(dept, dept));
    });
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadDoctors() {
  const params = new URLSearchParams();
  const search = document.getElementById('doc-filter-search').value.trim();
  const department = filterDeptSelect.value;
  if (search) params.set('search', search);
  if (department) params.set('department', department);

  try {
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiRequest(`/api/doctors${query}`);
    doctorsCache = res.data;
    renderDoctorsTable();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

function renderDoctorsTable() {
  if (doctorsCache.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-box">Kriterlere uygun doktor bulunamadı.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = doctorsCache.map((d) => `
    <tr>
      <td>
        <div class="fw-semibold">${escapeHtml(d.full_name)}</div>
        <small class="text-muted">${escapeHtml(d.phone)}</small>
      </td>
      <td><span class="badge bg-info text-dark">${escapeHtml(d.department)}</span></td>
      <td>
        <div>${escapeHtml(d.room_number)}</div>
        <small class="text-muted">${escapeHtml(d.working_hours)}</small>
      </td>
      <td>
        ${d.is_active
          ? '<span class="badge bg-success">Aktif</span>'
          : '<span class="badge bg-secondary">Pasif</span>'}
      </td>
      <td><span class="badge bg-light text-dark border">${d.pending_appointments || 0}</span></td>
      <td class="text-end text-nowrap">
        ${authed ? `
          <button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${d.id}">Düzenle</button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${d.id}">Sil</button>
        ` : '<span class="text-muted small">Giriş Gerekli</span>'}
      </td>
    </tr>
  `).join('');
}

function resetEditMode() {
  doctorIdInput.value = '';
  form.reset();
  document.getElementById('doctor-hours').value = '09:00 - 17:00';
  document.getElementById('doctor-active').checked = true;
  resetFormValidation(form);
  formTitle.textContent = 'Yeni Doktor Ekle';
  submitBtn.textContent = 'Doktoru Kaydet';
  cancelBtn.classList.add('d-none');
}

function fillEditForm(doctor) {
  doctorIdInput.value = doctor.id;
  document.getElementById('doctor-name').value = doctor.full_name;
  deptSelect.value = doctor.department;
  document.getElementById('doctor-room').value = doctor.room_number;
  document.getElementById('doctor-hours').value = doctor.working_hours;
  document.getElementById('doctor-phone').value = doctor.phone;
  document.getElementById('doctor-active').checked = Boolean(doctor.is_active);

  resetFormValidation(form);
  formTitle.textContent = 'Doktor Bilgilerini Güncelle';
  submitBtn.textContent = 'Değişiklikleri Kaydet';
  cancelBtn.classList.remove('d-none');
}

cancelBtn.addEventListener('click', resetEditMode);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!isAuthenticated()) return;

  const nameEl = document.getElementById('doctor-name');
  const roomEl = document.getElementById('doctor-room');
  const hoursEl = document.getElementById('doctor-hours');
  const phoneEl = document.getElementById('doctor-phone');
  const activeEl = document.getElementById('doctor-active');

  const nameOk = validateMinLength(nameEl, 3, 'Doktor Adı Soyadı');
  const deptOk = validateRequiredSelect(deptSelect, 'poliklinik');
  const roomOk = validateMinLength(roomEl, 2, 'Oda No');
  const hoursOk = validateMinLength(hoursEl, 5, 'Çalışma Saatleri');
  const phoneOk = validatePhone(phoneEl);

  if (!nameOk || !deptOk || !roomOk || !hoursOk || !phoneOk) return;

  const payload = {
    full_name: nameEl.value.trim(),
    department: deptSelect.value,
    room_number: roomEl.value.trim(),
    working_hours: hoursEl.value.trim(),
    phone: phoneEl.value.trim(),
    is_active: activeEl.checked
  };

  const editingId = doctorIdInput.value;
  try {
    const res = await apiRequest(editingId ? `/api/doctors/${editingId}` : '/api/doctors', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showToast(res.message, 'success');
    resetEditMode();
    loadDoctors();
  } catch (err) {
    showToast(err.message, 'danger');
  }
});

tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const doctor = doctorsCache.find((d) => d.id === id);
  if (!doctor) return;

  if (btn.dataset.action === 'edit') {
    fillEditForm(doctor);
    return;
  }

  if (btn.dataset.action === 'delete') {
    const confirmed = await askConfirmation({
      title: 'Doktor Kaydını Sil',
      message: `${doctor.full_name} kaydını ve bağlı randevuları silmek istediğinize emin misiniz?`
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/doctors/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      if (Number(doctorIdInput.value) === id) resetEditMode();
      loadDoctors();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
});

filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  loadDoctors();
});
filterDeptSelect.addEventListener('change', loadDoctors);

applyDoctorWriteGuard();
Promise.all([loadDepartments(), loadDoctors()]);
