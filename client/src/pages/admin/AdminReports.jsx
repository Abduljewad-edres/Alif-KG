import { useEffect, useState } from 'react';
import { Printer, Download } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import EthiopianDatePicker from '../../components/EthiopianDatePicker';
import api from '../../services/api';
import {
  formatDate,
  formatETB,
  getCurrentEthiopianDate,
  getMonthName,
  getTodayIsoUTC,
} from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

const REPORT_KEYS = [
  'students-summary',
  'students-by-class',
  'teachers-info',
  'attendance-daily',
  'attendance-monthly',
  'attendance-absences',
  'fees-collection',
  'invoices-status',
  'outstanding-balances',
  'manual-verification',
];

export default function AdminReports() {
  const { lang, t, tStatus } = useLanguage();
  const etNow = getCurrentEthiopianDate(lang);
  const [type, setType] = useState('fees-collection');
  const [month, setMonth] = useState(etNow.month);
  const [year, setYear] = useState(etNow.year);
  const [date, setDate] = useState(getTodayIsoUTC());
  const [report, setReport] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/reports', { params: { type, month, year, date } }),
      api.get('/reports/activity-logs', { params: { limit: 15 } }),
    ]).then(([repRes, logRes]) => {
      if (ignore) return;
      setReport(repRes.data);
      setLogs(logRes.data.logs);
    });
    return () => {
      ignore = true;
    };
  }, [type, month, year, date]);

  function exportCSV() {
    if (!report?.rows?.length) return;
    const rows = report.rows.map((r) => JSON.stringify(r));
    const blob = new Blob([rows.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-${year}-${month}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout title={t('reports.pageTitle')}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 no-print">
          <div className="flex flex-wrap items-center gap-3">
            <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold">
              {REPORT_KEYS.map((key) => (
                <option key={key} value={key}>{t(`reports.types.${key}`)}</option>
              ))}
            </select>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
              {Array.from({ length: 13 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>{getMonthName(m, lang)}</option>
              ))}
            </select>
            <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            {type === 'attendance-daily' && (
              <EthiopianDatePicker value={date} onChange={setDate} />
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportCSV} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold hover:bg-slate-50">
              <Download className="w-4 h-4" /> {t('reports.exportBtn')}
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
              <Printer className="w-4 h-4" /> {t('reports.printBtn')}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900 font-display">{t(`reports.types.${type}`)}</h2>
          {report?.summary && (
            <div className="flex flex-wrap gap-3">
              {Object.entries(report.summary).map(([k, v]) => (
                <div key={k} className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-sm">
                  <span className="text-xs uppercase font-bold text-slate-500 mr-2">{tStatus(k) || k}:</span>
                  <span className="font-extrabold text-slate-900">
                    {['expected', 'collected', 'outstanding', 'totalOutstanding'].includes(k) ? formatETB(v, lang) : v}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2.5 text-left">#</th>
                  <th className="px-3 py-2.5 text-left">{t('reports.colRecord')}</th>
                  <th className="px-3 py-2.5 text-left">{t('reports.colDetails')}</th>
                  <th className="px-3 py-2.5 text-left">{t('reports.colStatusValue')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report?.rows || []).map((row, idx) => (
                  <tr key={row._id || idx}>
                    <td className="px-3 py-2.5 text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {row.fullName || row.className || row.invoiceNumber || row.paymentId || row.studentId?.fullName || row.userId?.fullName}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 text-xs">
                      {row.studentId?.fullName || row.teacherId || row.classId?.className || row.userId?.email || formatDate(row.date || row.createdAt, lang)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">
                      {row.balance !== undefined
                        ? `${tStatus(row.status)} (${formatETB(row.totalAmount, lang)} / ${formatETB(row.balance, lang)})`
                        : row.amount !== undefined
                        ? `${tStatus(row.status)} — ${formatETB(row.amount, lang)}`
                        : row.status
                        ? tStatus(row.status)
                        : row.studentIds
                        ? t('classes.studentsCount', { enrolled: row.studentIds.length, capacity: row.capacity || row.studentIds.length })
                        : t('common.active')}
                    </td>
                  </tr>
                ))}
                {(!report?.rows || report.rows.length === 0) && (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-400">{t('reports.noRecords')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs no-print">
          <h3 className="text-base font-bold text-slate-900 font-display mb-3">{t('reports.auditLogsTitle')}</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {logs.map((l) => (
              <div key={l._id} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50">
                <span>
                  <strong className="text-slate-900">{l.action}</strong> — {l.description}
                </span>
                <span className="text-slate-400">{formatDate(l.createdAt, lang)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
