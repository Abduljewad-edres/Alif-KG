export const ETHIOPIAN_MONTHS = [
  'Meskerem',
  'Tikimt',
  'Hidar',
  'Tahsas',
  'Tir',
  'Yekatit',
  'Megabit',
  'Miazia',
  'Ginbot',
  'Sene',
  'Hamle',
  'Nehase',
  'Pagume',
];

export const ETHIOPIAN_MONTHS_AM = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜ',
];

const ETHIOPIC_EPOCH = 1723856;

export function isEthiopianLeapYear(etYear) {
  return ((Number(etYear) % 4) + 4) % 4 === 3;
}

export function getDaysInEthiopianMonth(etYear, etMonth) {
  const m = Number(etMonth);
  if (m >= 1 && m <= 12) return 30;
  if (m === 13) return isEthiopianLeapYear(etYear) ? 6 : 5;
  return 30;
}

export function gregorianToJDN(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToEthiopian(jdn) {
  const r = (jdn - ETHIOPIC_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year =
    4 * Math.floor((jdn - ETHIOPIC_EPOCH) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return { year, month, day };
}

export function ethiopianToJDN(year, month, day) {
  return (
    ETHIOPIC_EPOCH +
    365 +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * month +
    day -
    31
  );
}

export function jdnToGregorian(jdn) {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

export function getEthiopianMonthName(monthNum, lang = 'en') {
  const list = lang === 'am' ? ETHIOPIAN_MONTHS_AM : ETHIOPIAN_MONTHS;
  return list[(Number(monthNum) || 1) - 1] || '';
}

export function gregorianToEthiopian(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const jdn = gregorianToJDN(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  const et = jdnToEthiopian(jdn);
  return {
    ...et,
    monthName: getEthiopianMonthName(et.month),
    formatted: `${getEthiopianMonthName(et.month)} ${et.day}, ${et.year} E.C.`,
  };
}

export function ethiopianToGregorian(etYear, etMonth, etDay) {
  const maxDay = getDaysInEthiopianMonth(etYear, etMonth);
  const safeDay = Math.min(Math.max(1, Number(etDay) || 1), maxDay);
  const jdn = ethiopianToJDN(Number(etYear), Number(etMonth), safeDay);
  const g = jdnToGregorian(jdn);
  return new Date(Date.UTC(g.year, g.month - 1, g.day));
}

export function getCurrentEthiopianDate() {
  return gregorianToEthiopian(new Date());
}

export function getEthiopianMonthRangeUTC(etYear, etMonth) {
  const y = Number(etYear);
  const m = Number(etMonth);
  const start = ethiopianToGregorian(y, m, 1);
  const lastDay = getDaysInEthiopianMonth(y, m);
  const endDate = ethiopianToGregorian(y, m, lastDay);
  const end = new Date(
    Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate(), 23, 59, 59, 999)
  );
  return { start, end };
}

export function formatEthiopianDate(dateInput) {
  const et = gregorianToEthiopian(dateInput);
  return et ? et.formatted : '—';
}

export function formatEthiopianMonthYear(etMonth, etYear, lang = 'en') {
  const suffix = lang === 'am' ? 'ዓ.ም.' : 'E.C.';
  return `${getEthiopianMonthName(etMonth, lang)} ${etYear} ${suffix}`;
}
