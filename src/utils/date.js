// Türkiye saatine (Europe/Istanbul) göre YYYY-MM-DD formatında tarih döndürür
function localDate(offsetDays = 0) {
  const target = new Date(Date.now() + offsetDays * 86400000);
  return target.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
}

module.exports = {
  localDate
};
