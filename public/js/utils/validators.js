/**
 * İstemci tarafı ortak form doğrulama ve güvenli HTML çıktı yardımcıları.
 */

/**
 * XSS koruması için metni güvenli HTML karakterlerine dönüştürür.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Alanı geçersiz olarak işaretler ve altındaki invalid-feedback mesajını günceller.
 */
export function setFieldError(inputEl, message) {
  if (!inputEl) return false;
  inputEl.classList.add('is-invalid');
  inputEl.classList.remove('is-valid');
  const feedbackEl = inputEl.parentElement.querySelector('.invalid-feedback');
  if (feedbackEl && message) {
    feedbackEl.textContent = message;
  }
  return false;
}

/**
 * Alanı geçerli olarak işaretler.
 */
export function clearFieldError(inputEl) {
  if (!inputEl) return true;
  inputEl.classList.remove('is-invalid');
  return true;
}

/**
 * Formdaki tüm doğrulama işaretlerini sıfırlar.
 */
export function resetFormValidation(formEl) {
  if (!formEl) return;
  formEl.querySelectorAll('.is-invalid, .is-valid').forEach((el) => {
    el.classList.remove('is-invalid', 'is-valid');
  });
}

export function validateMinLength(inputEl, minLen, label) {
  const value = inputEl.value.trim();
  if (value.length < minLen) {
    return setFieldError(inputEl, `${label} en az ${minLen} karakter olmalıdır.`);
  }
  return clearFieldError(inputEl);
}

export function validateEmail(inputEl) {
  const value = inputEl.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return setFieldError(inputEl, 'Geçerli bir e-posta adresi giriniz.');
  }
  return clearFieldError(inputEl);
}

export function validatePhone(inputEl) {
  const digits = inputEl.value.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 11) {
    return setFieldError(inputEl, 'Telefon numarası 10 veya 11 haneli olmalıdır (Örn: 05321234567).');
  }
  return clearFieldError(inputEl);
}

export function validateIdentityNo(inputEl) {
  const value = inputEl.value.trim();
  if (!/^[1-9]\d{10}$/.test(value)) {
    return setFieldError(inputEl, 'TC Kimlik No 11 haneli olmalı ve 0 ile başlamamalıdır.');
  }
  return clearFieldError(inputEl);
}

export function validateRequiredSelect(selectEl, label) {
  if (!selectEl.value) {
    return setFieldError(selectEl, `Lütfen ${label} seçiniz.`);
  }
  return clearFieldError(selectEl);
}
