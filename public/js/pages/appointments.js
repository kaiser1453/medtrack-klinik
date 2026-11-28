import { apiRequest } from '../api/apiClient.js';
import {
  escapeHtml,
  resetFormValidation,
  setFieldError,
  clearFieldError,
  validateMinLength,
  validateRequiredSelect
} from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { renderStatusBadge } from '../components/statusBadge.js';
import { showToast } from '../components/toast.js';
import { askConfirmation } from '../components/confirmModal.js';

renderNavbar('appointments');
renderFooter();

const form = document.getElementById('appointment-form');
const formTitle = document.getElementById('appt-form-title');
const submitBtn = document.getElementById('appt-submit-btn');
const cancelBtn = document.getElementById('appt-cancel-btn');
const errorAlert = document.getElementById('appt-error-alert');
const apptIdInput = document.getElementById('appt-id');

const patientSelect = document.getElementById('appt-patient');
const doctorSelect = document.getElementById('appt-doctor');
const dateInput = document.getElementById('appt-date');
const timeSelect = document.getElementById('appt-time');
const complaintInput = document.getElementById('appt-complaint');

const filterForm = document.getElementById('appt-filter-form');
const filterStatus = document.getElementById('appt-filter-status');
const tbody = document.getElementById('appointments-table-body');

let appointmentsCache = [];

function showInlineError(msg) {
  if (!msg) {
    errorAlert.classList.add('d-none');
    errorAlert.textContent = '';
    return;
  }
  errorAlert.textContent = msg;
  errorAlert.classList.remove('d-none');
}

async function loadSelectOptions() {
  try {
    const [patientsRes, doctorsRes] = await Promise.all([
      apiRequest('/api/patients'),
      apiRequest('/api/doctors?activeOnly=true')
    ]);

    patientsRes.data.forEach((p) => {
      patientSelect.add(new Option(`${p.full_name} (${p.identity_no})`, p.id));
    });

    doctorsRes.data.forEach((d) => {
      doctorSelect.add(new Option(`${d.full_name} - ${d.department}`, d.id));
    });
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadAppointments() {
  const params = new URLSearchParams();
  const search = document.getElementById('appt-filter-search').value.trim();
  const status = filterStatus.value;
  const date = document.getElementById('appt-filter-date').value;

  if (search) params.set('search', search);
  if (status) params.set('status', status);
  if (date) params.set('date', date);

  try {
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiRequest(`/api/appointments${query}`);
    appointmentsCache = res.data;
    renderTable();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

function renderTable() {
  if (appointmentsCache.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="mt-empty-state">
          <i class="bi bi-calendar-x fs-3 d-block mb-2"></i>
          Filtreye uygun randevu bulunamadı.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = appointmentsCache.map((a) => `
    <tr>
      <td>
        <div class="fw-semibold">${escapeHtml(a.appointment_date)}</div>
        <small class="text-secondary">${escapeHtml(a.appointment_time)}</small>
      </td>
      <td>
        <div class="fw-semibold">${escapeHtml(a.patient_name)}</div>
        <small class="text-secondary">${escapeHtml(a.complaint)}</small>
      </td>
      <td>
        <div>${escapeHtml(a.doctor_name)}</div>
        <small class="text-secondary">${escapeHtml(a.doctor_department)} &bull; ${escapeHtml(a.doctor_room)}</small>
      </td>
      <td>${renderStatusBadge(a.status)}</td>
      <td class="text-end text-nowrap">
        ${a.status === 'Bekliyor' ? `
          <button type="button" class="btn btn-sm btn-outline-success me-1" data-action="complete" data-id="${a.id}" title="Tamamlandı İşaretle">
            <i class="bi bi-check-lg"></i>
          </button>
          <button type="button" class="btn btn-sm btn-outline-warning me-1" data-action="cancel" data-id="${a.id}" title="İptal Et">
            <i class="bi bi-x-circle"></i>
          </button>
        ` : ''}
        <button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${a.id}" title="Düzenle">
          <i class="bi bi-pencil"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${a.id}" title="Sil">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function resetEditMode() {
  apptIdInput.value = '';
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  resetFormValidation(form);
  showInlineError('');
  formTitle.textContent = 'Yeni Randevu Oluştur';
  submitBtn.innerHTML = '<i class="bi bi-calendar-plus me-1"></i>Randevuyu Kaydet';
  cancelBtn.classList.add('d-none');
}

function fillEditForm(appt) {
  apptIdInput.value = appt.id;
  patientSelect.value = appt.patient_id;
  doctorSelect.value = appt.doctor_id;
  dateInput.value = appt.appointment_date;
  timeSelect.value = appt.appointment_time;
  complaintInput.value = appt.complaint;

  resetFormValidation(form);
  showInlineError('');
  formTitle.textContent = 'Randevuyu Düzenle';
  submitBtn.innerHTML = '<i class="bi bi-check2 me-1"></i>Randevuyu Güncelle';
  cancelBtn.classList.remove('d-none');
}

cancelBtn.addEventListener('click', resetEditMode);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showInlineError('');

  const today = new Date().toISOString().slice(0, 10);
  const editingId = apptIdInput.value;
  let dateOk = true;
  if (!dateInput.value) {
    dateOk = setFieldError(dateInput, 'Randevu tarihi zorunludur.');
  } else if (!editingId && dateInput.value < today) {
    dateOk = setFieldError(dateInput, 'Geçmiş bir tarihe yeni randevu alınamaz.');
  } else {
    dateOk = clearFieldError(dateInput);
  }

  const valid =
    validateRequiredSelect(patientSelect, 'hasta') &
    validateRequiredSelect(doctorSelect, 'doktor') &
    dateOk &
    validateRequiredSelect(timeSelect, 'saat') &
    validateMinLength(complaintInput, 3, 'Başvuru Şikayeti');

  if (!valid) return;

  const payload = {
    patient_id: Number(patientSelect.value),
    doctor_id: Number(doctorSelect.value),
    appointment_date: dateInput.value,
    appointment_time: timeSelect.value,
    complaint: complaintInput.value.trim()
  };

  try {
    const res = await apiRequest(editingId ? `/api/appointments/${editingId}` : '/api/appointments', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showToast(res.message, 'success');
    resetEditMode();
    loadAppointments();
  } catch (err) {
    showInlineError(err.message);
    showToast(err.message, 'danger');
  }
});

tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;
  const appt = appointmentsCache.find((a) => a.id === id);
  if (!appt) return;

  if (action === 'edit') {
    fillEditForm(appt);
    return;
  }

  if (action === 'complete' || action === 'cancel') {
    const nextStatus = action === 'complete' ? 'Tamamlandı' : 'İptal';
    try {
      const res = await apiRequest(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      showToast(res.message, 'success');
      loadAppointments();
    } catch (err) {
      showToast(err.message, 'danger');
    }
    return;
  }

  if (action === 'delete') {
    const confirmed = await askConfirmation({
      title: 'Randevuyu Sil',
      message: `${appt.patient_name} hastasının ${appt.appointment_date} (${appt.appointment_time}) randevusunu silmek istiyor musunuz?`,
      confirmText: 'Evet, Sil'
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/appointments/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      if (Number(apptIdInput.value) === id) resetEditMode();
      loadAppointments();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
});

filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  loadAppointments();
});
filterStatus.addEventListener('change', loadAppointments);

dateInput.value = new Date().toISOString().slice(0, 10);
Promise.all([loadSelectOptions(), loadAppointments()]);
