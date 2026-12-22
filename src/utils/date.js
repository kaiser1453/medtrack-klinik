/**
 * Türkiye saat dilimine (Europe/Istanbul) göre tarih yardımcıları.
 */

/**
 * Bugünden offsetDays gün sonrasını YYYY-MM-DD biçiminde döner.
 */
function localDate(offsetDays = 0) {
  const target = new Date(Date.now() + offsetDays * 86400000);
  return target.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
}

module.exports = {
  localDate
};
