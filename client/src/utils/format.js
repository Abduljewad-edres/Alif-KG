import {
  ETHIOPIAN_MONTHS,
  ETHIOPIAN_MONTHS_AM,
  getCurrentEthiopianDate,
  getEthiopianMonthName,
  getTodayIsoUTC,
  gregorianToEthiopian,
} from './ethiopianCalendar';

export { ETHIOPIAN_MONTHS, ETHIOPIAN_MONTHS_AM, getCurrentEthiopianDate, getTodayIsoUTC };

export function formatETB(amount, lang = 'en') {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return lang === 'am' ? `${formatted} ብር` : `${formatted} ETB`;
}

export function formatDate(dateVal, lang = 'en') {
  if (!dateVal) return '—';
  const et = gregorianToEthiopian(dateVal, lang);
  return et ? et.formatted : '—';
}

export function getMonthName(monthNum, lang = 'en') {
  return getEthiopianMonthName(monthNum, lang);
}
