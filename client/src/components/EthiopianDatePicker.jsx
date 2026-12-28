import {
  ETHIOPIAN_MONTHS,
  ETHIOPIAN_MONTHS_AM,
  ethiopianToIsoUTC,
  getCurrentEthiopianDate,
  getDaysInEthiopianMonth,
  gregorianToEthiopian,
} from '../utils/ethiopianCalendar';
import { useLanguage } from '../hooks/useLanguage';

export default function EthiopianDatePicker({
  value,
  onChange,
  allowEmpty = false,
  minYear = 1995,
  maxYear,
  required = false,
}) {
  const { lang, t } = useLanguage();
  const etNow = getCurrentEthiopianDate(lang);
  const effectiveMaxYear = maxYear || etNow.year + 5;
  const parsed = value ? gregorianToEthiopian(value, lang) : null;

  const year = parsed?.year ?? (allowEmpty ? '' : etNow.year);
  const month = parsed?.month ?? (allowEmpty ? '' : etNow.month);
  const day = parsed?.day ?? (allowEmpty ? '' : etNow.day);

  const monthNames = lang === 'am' ? ETHIOPIAN_MONTHS_AM : ETHIOPIAN_MONTHS;
  const ecSuffix = t('common.ecSuffix');
  const maxDays = year && month ? getDaysInEthiopianMonth(year, month) : 30;
  const years = [];
  for (let y = effectiveMaxYear; y >= minYear; y -= 1) {
    years.push(y);
  }

  function emit(nextY, nextM, nextD) {
    const yVal = Number(nextY || etNow.year);
    const mVal = Number(nextM || 1);
    const dVal = Number(nextD || 1);
    onChange(ethiopianToIsoUTC(yVal, mVal, dVal));
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <select
        required={required}
        value={month}
        onChange={(e) => {
          const val = e.target.value;
          if (!val && allowEmpty) {
            onChange('');
            return;
          }
          emit(year || etNow.year, val, day || 1);
        }}
        className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
        aria-label={t('common.month')}
      >
        {allowEmpty && <option value="">{t('common.month')}</option>}
        {monthNames.map((name, idx) => (
          <option key={name} value={idx + 1}>
            {name}
          </option>
        ))}
      </select>

      <select
        required={required}
        value={day}
        onChange={(e) => {
          const val = e.target.value;
          if (!val && allowEmpty) {
            onChange('');
            return;
          }
          emit(year || etNow.year, month || 1, val);
        }}
        className="w-16 px-2 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
        aria-label={t('common.day')}
      >
        {allowEmpty && <option value="">{t('common.day')}</option>}
        {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>

      <select
        required={required}
        value={year}
        onChange={(e) => {
          const val = e.target.value;
          if (!val && allowEmpty) {
            onChange('');
            return;
          }
          emit(val, month || 1, day || 1);
        }}
        className="w-28 px-2 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
        aria-label={t('common.year')}
      >
        {allowEmpty && <option value="">{t('common.year')}</option>}
        {years.map((y) => (
          <option key={y} value={y}>
            {y} {ecSuffix}
          </option>
        ))}
      </select>

      {allowEmpty && value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="px-2 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          {t('common.clear')}
        </button>
      )}
    </div>
  );
}
