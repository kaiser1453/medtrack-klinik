import { apiRequest } from '../api/apiClient.js';
import {
  escapeHtml,
  resetFormValidation,
  setFieldError,
  clearFieldError,
  validateIdentityNo,
  validateMinLength,
  validatePhone,
  validateRequiredSelect
} from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { askConfirmation } from '../components/confirmModal.js';

renderNavbar('patients');
renderFooter();

const form = document.getElementById('patient-form');
const formTitle = document.getElementById('patient-form-title');
const submitBtn = document.getElementById('patient-submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const patientIdInput = document.getElementById('patient-id');
const bloodSelect = document.getElementById('patient-blood');
const filterBloodSelect = document.getElementById('filter-blood');
const filterForm = document.getElementById('patient-filter-form');
const tbody = document.getElementById('patients-table-body');

let patientsCache = [];

async function loadBloodTypes() {
  try {
    const res = await apiRequest('/api/meta');
    res.data.bloodTypes.forEach((bt) => {
      bloodSelect.add(new Option(bt, bt));
      filterBloodSelect.add(new Option(bt, bt));
    });
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadPatients() {
  const params = new URLSearchParams();
  const search = document.getElementById('filter-search').value.trim();
  const bloodType = filterBloodSelect.value;
  if (search) params.set('search', search);
  if (bloodType) params.set('bloodType', bloodType);

  try {
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiRequest(`/api/patients${query}`);
    patientsCache = res.data;
    renderPatientsTable();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

function renderPatientsTable() {
  if (patientsCache.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="mt-empty-state">
          <i class="bi bi-person-x fs-3 d-block mb-2"></i>
          Kayıtlı hasta bulunamadı.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = patientsCache.map((p) => `
    <tr>
      <td>
        <div class="fw-semibold">${escapeHtml(p.full_name)}</div>
        <small class="text-secondary">${escapeHtml(p.chronic_notes || 'Kronik not yok')}</small>
      </td>
      <td><code>${escapeHtml(p.identity_no)}</code></td>
      <td>
        <div>${escapeHtml(p.phone)}</div>
        <small class="text-secondary">D.T: ${escapeHtml(p.birth_date)}</small>
      </td>
      <td><span class="badge bg-danger">${escapeHtml(p.blood_type)}</span></td>
      <td><span class="badge bg-light text-dark border">${p.total_appointments || 0}</span></td>
      <td class="text-end">
        <button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${p.id}" title="Düzenle">
          <i class="bi bi-pencil"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${p.id}" title="Sil">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function resetEditMode() {
  patientIdInput.value = '';
  form.reset();
  resetFormValidation(form);
  formTitle.textContent = 'Yeni Hasta Ekle';
  submitBtn.innerHTML = '<i class="bi bi-save me-1"></i>Hastayı Kaydet';
  cancelEditBtn.classList.add('d-none');
}

function fillEditForm(patient) {
  patientIdInput.value = patient.id;
  document.getElementById('patient-name').value = patient.full_name;
  document.getElementById('patient-identity').value = patient.identity_no;
  document.getElementById('patient-phone').value = patient.phone;
  document.getElementById('patient-birth').value = patient.birth_date;
  bloodSelect.value = patient.blood_type;
  document.getElementById('patient-notes').value = patient.chronic_notes || '';

  resetFormValidation(form);
  formTitle.textContent = 'Hasta Bilgilerini Güncelle';
  submitBtn.innerHTML = '<i class="bi bi-check2 me-1"></i>Değişiklikleri Kaydet';
  cancelEditBtn.classList.remove('d-none');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

cancelEditBtn.addEventListener('click', resetEditMode);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nameEl = document.getElementById('patient-name');
  const identityEl = document.getElementById('patient-identity');
  const phoneEl = document.getElementById('patient-phone');
  const birthEl = document.getElementById('patient-birth');
  const notesEl = document.getElementById('patient-notes');

  const today = new Date().toISOString().slice(0, 10);
  const birthValid = !birthEl.value || birthEl.value > today
    ? setFieldError(birthEl, 'Geçerli ve bugünden ileri olmayan bir doğum tarihi seçiniz.')
    : clearFieldError(birthEl);

  const valid =
    validateMinLength(nameEl, 3, 'Ad Soyad') &
    validateIdentityNo(identityEl) &
    validatePhone(phoneEl) &
    birthValid &
    validateRequiredSelect(bloodSelect, 'kan grubu');

  if (!valid) return;

  const payload = {
    full_name: nameEl.value.trim(),
    identity_no: identityEl.value.trim(),
    phone: phoneEl.value.trim(),
    birth_date: birthEl.value,
    blood_type: bloodSelect.value,
    chronic_notes: notesEl.value.trim()
  };

  const editingId = patientIdInput.value;
  try {
    const res = await apiRequest(editingId ? `/api/patients/${editingId}` : '/api/patients', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showToast(res.message, 'success');
    resetEditMode();
    loadPatients();
  } catch (err) {
    showToast(err.message, 'danger');
  }
});

tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const patient = patientsCache.find((p) => p.id === id);
  if (!patient) return;

  if (btn.dataset.action === 'edit') {
    fillEditForm(patient);
    return;
  }

  if (btn.dataset.action === 'delete') {
    const confirmed = await askConfirmation({
      title: 'Hasta Kaydını Sil',
      message: `${patient.full_name} adlı hastayı ve bağlı randevularını silmek istediğinizden emin misiniz?`,
      confirmText: 'Evet, Sil'
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/patients/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      if (Number(patientIdInput.value) === id) resetEditMode();
      loadPatients();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
});

filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  loadPatients();
});
filterBloodSelect.addEventListener('change', loadPatients);

Promise.all([loadBloodTypes(), loadPatients()]);
