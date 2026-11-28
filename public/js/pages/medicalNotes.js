import { apiRequest } from '../api/apiClient.js';
import {
  escapeHtml,
  resetFormValidation,
  validateMinLength,
  validateRequiredSelect
} from '../utils/validators.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { askConfirmation } from '../components/confirmModal.js';

renderNavbar('notes');
renderFooter();

const form = document.getElementById('note-form');
const formTitle = document.getElementById('note-form-title');
const submitBtn = document.getElementById('note-submit-btn');
const cancelBtn = document.getElementById('note-cancel-btn');
const noteIdInput = document.getElementById('note-id');
const apptGroup = document.getElementById('note-appointment-group');
const apptSelect = document.getElementById('note-appointment');
const diagnosisInput = document.getElementById('note-diagnosis');
const prescriptionInput = document.getElementById('note-prescription');
const doctorNotesInput = document.getElementById('note-doctor-notes');

const filterForm = document.getElementById('note-filter-form');
const notesListEl = document.getElementById('notes-list');

let notesCache = [];

async function loadEligibleAppointments() {
  try {
    const res = await apiRequest('/api/appointments');
    apptSelect.innerHTML = '<option value="">Randevu Seçiniz</option>';
    res.data
      .filter((a) => a.status !== 'İptal')
      .forEach((a) => {
        const label = `#${a.id} | ${a.appointment_date} ${a.appointment_time} - ${a.patient_name} (${a.doctor_name})`;
        apptSelect.add(new Option(label, a.id));
      });
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function loadNotes() {
  const search = document.getElementById('note-filter-search').value.trim();
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  try {
    const res = await apiRequest(`/api/notes${query}`);
    notesCache = res.data;
    renderNotes();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

function renderNotes() {
  if (notesCache.length === 0) {
    notesListEl.innerHTML = `
      <div class="mt-empty-state border rounded-3">
        <i class="bi bi-journal-x fs-3 d-block mb-2"></i>
        Henüz eşleşen muayene notu bulunamadı.
      </div>
    `;
    return;
  }

  notesListEl.innerHTML = notesCache.map((n) => `
    <article class="border rounded-3 p-3 bg-white">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
        <div>
          <h3 class="h6 fw-bold mb-0 text-primary">${escapeHtml(n.diagnosis)}</h3>
          <small class="text-secondary">
            <strong>${escapeHtml(n.patient_name)}</strong> (${escapeHtml(n.patient_identity_no)}) &bull;
            ${escapeHtml(n.doctor_name)} (${escapeHtml(n.doctor_department)})
          </small>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span class="badge bg-light text-dark border me-1">
            ${escapeHtml(n.appointment_date)} ${escapeHtml(n.appointment_time)}
          </span>
          <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${n.id}" title="Düzenle">
            <i class="bi bi-pencil"></i>
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${n.id}" title="Sil">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
      <div class="small mb-1">
        <strong>Reçete / Tedavi:</strong> ${escapeHtml(n.prescription)}
      </div>
      ${n.doctor_notes ? `<div class="small text-secondary mb-1"><strong>Doktor Notu:</strong> ${escapeHtml(n.doctor_notes)}</div>` : ''}
      <div class="small text-muted">Kaydeden: ${escapeHtml(n.recorded_by)}</div>
    </article>
  `).join('');
}

function resetEditMode() {
  noteIdInput.value = '';
  form.reset();
  resetFormValidation(form);
  apptGroup.classList.remove('d-none');
  formTitle.textContent = 'Yeni Muayene Notu Ekle';
  submitBtn.innerHTML = '<i class="bi bi-journal-check me-1"></i>Muayene Notunu Kaydet';
  cancelBtn.classList.add('d-none');
}

function fillEditForm(note) {
  noteIdInput.value = note.id;
  apptGroup.classList.add('d-none');
  diagnosisInput.value = note.diagnosis;
  prescriptionInput.value = note.prescription;
  doctorNotesInput.value = note.doctor_notes || '';

  resetFormValidation(form);
  formTitle.textContent = 'Muayene Notunu Güncelle';
  submitBtn.innerHTML = '<i class="bi bi-check2 me-1"></i>Değişiklikleri Kaydet';
  cancelBtn.classList.remove('d-none');
}

cancelBtn.addEventListener('click', resetEditMode);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editingId = noteIdInput.value;

  const apptValid = editingId ? true : validateRequiredSelect(apptSelect, 'randevu');
  const valid =
    apptValid &
    validateMinLength(diagnosisInput, 3, 'Tanı / Teşhis') &
    validateMinLength(prescriptionInput, 3, 'Reçete / Tedavi Planı');

  if (!valid) return;

  const payload = {
    diagnosis: diagnosisInput.value.trim(),
    prescription: prescriptionInput.value.trim(),
    doctor_notes: doctorNotesInput.value.trim()
  };
  if (!editingId) {
    payload.appointment_id = Number(apptSelect.value);
  }

  try {
    const res = await apiRequest(editingId ? `/api/notes/${editingId}` : '/api/notes', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showToast(res.message, 'success');
    resetEditMode();
    loadNotes();
  } catch (err) {
    showToast(err.message, 'danger');
  }
});

notesListEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const note = notesCache.find((n) => n.id === id);
  if (!note) return;

  if (btn.dataset.action === 'edit') {
    fillEditForm(note);
    return;
  }

  if (btn.dataset.action === 'delete') {
    const confirmed = await askConfirmation({
      title: 'Muayene Notunu Sil',
      message: `"${note.diagnosis}" başlıklı muayene notunu silmek istediğinizden emin misiniz?`,
      confirmText: 'Evet, Sil'
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/notes/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      if (Number(noteIdInput.value) === id) resetEditMode();
      loadNotes();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
});

filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  loadNotes();
});

Promise.all([loadEligibleAppointments(), loadNotes()]);
