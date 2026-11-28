import { apiRequest } from '../api/apiClient.js';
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
        <td colspan="6" class="mt-empty-state">
          <i class="bi bi-person-badge fs-3 d-block mb-2"></i>
          Kriterlere uygun doktor bulunamadı.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = doctorsCache.map((d) => `
    <tr>
      <td>
        <div class="fw-semibold">${escapeHtml(d.full_name)}</div>
        <small class="text-secondary">${escapeHtml(d.phone)}</small>
      </td>
      <td><span class="badge bg-info text-dark">${escapeHtml(d.department)}</span></td>
      <td>
        <div class="fw-medium">${escapeHtml(d.room_number)}</div>
        <small class="text-secondary">${escapeHtml(d.working_hours)}</small>
      </td>
      <td>
        ${d.is_active
          ? '<span class="badge bg-success">Aktif</span>'
          : '<span class="badge bg-secondary">Pasif</span>'}
      </td>
      <td><span class="badge bg-light text-dark border">${d.pending_appointments || 0}</span></td>
      <td class="text-end">
        <button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${d.id}" title="Düzenle">
          <i class="bi bi-pencil"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${d.id}" title="Sil">
          <i class="bi bi-trash"></i>
        </button>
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
  submitBtn.innerHTML = '<i class="bi bi-save me-1"></i>Doktoru Kaydet';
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
  submitBtn.innerHTML = '<i class="bi bi-check2 me-1"></i>Değişiklikleri Kaydet';
  cancelBtn.classList.remove('d-none');
}

cancelBtn.addEventListener('click', resetEditMode);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nameEl = document.getElementById('doctor-name');
  const roomEl = document.getElementById('doctor-room');
  const hoursEl = document.getElementById('doctor-hours');
  const phoneEl = document.getElementById('doctor-phone');
  const activeEl = document.getElementById('doctor-active');

  const valid =
    validateMinLength(nameEl, 3, 'Doktor Adı Soyadı') &
    validateRequiredSelect(deptSelect, 'poliklinik') &
    validateMinLength(roomEl, 2, 'Oda No') &
    validateMinLength(hoursEl, 5, 'Çalışma Saatleri') &
    validatePhone(phoneEl);

  if (!valid) return;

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
      message: `${doctor.full_name} kaydını ve bağlı randevuları silmek istediğinize emin misiniz?`,
      confirmText: 'Evet, Sil'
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

Promise.all([loadDepartments(), loadDoctors()]);
