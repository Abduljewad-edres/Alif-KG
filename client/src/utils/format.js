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

export function getServerOrigin() {
  const explicit = import.meta.env.VITE_SERVER_URL;
  if (explicit) return explicit.replace(/\/+$/, '');
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    return apiUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');
  }
  return '';
}

export function resolveFileUrl(filePath) {
  if (!filePath) return '';
  if (/^(https?:|data:|blob:)/i.test(filePath)) return filePath;
  const normalized = filePath.startsWith('/') ? filePath : `/${filePath}`;
  const origin = getServerOrigin();
  return origin ? `${origin}${normalized}` : normalized;
}
