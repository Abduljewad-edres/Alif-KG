import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDate, getCurrentEthiopianDate, getMonthName } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentAttendance() {
  const { lang, t, tStatus } = useLanguage();
  const etNow = getCurrentEthiopianDate(lang);
  const [children, setChildren] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [month, setMonth] = useState(etNow.month);
  const [year, setYear] = useState(etNow.year);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, Present: 0, Absent: 0, Late: 0, Permission: 0 });

  useEffect(() => {
    api.get('/parent/children').then((res) => setChildren(res.data.children || []));
  }, []);

  useEffect(() => {
    api
      .get('/parent/attendance', { params: { studentId: studentId || undefined, month, year } })
      .then((res) => {
        setRecords(res.data.attendance || []);
        setSummary(res.data.summary || { total: 0, Present: 0, Absent: 0, Late: 0, Permission: 0 });
      });
  }, [studentId, month, year]);

  return (
    <DashboardLayout title={t('parentPortal.attendanceTitle')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="">{t('parentPortal.allMyChildren')}</option>
            {children.map((c) => (
              <option key={c._id} value={c._id}>{c.fullName}</option>
            ))}
          </select>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            {Array.from({ length: 13 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>{getMonthName(m, lang)}</option>
            ))}
          </select>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-emerald-700 uppercase">{tStatus('Present')}</p>
            <p className="text-2xl font-extrabold text-emerald-900 font-display">{summary.Present || 0}</p>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-rose-700 uppercase">{tStatus('Absent')}</p>
            <p className="text-2xl font-extrabold text-rose-900 font-display">{summary.Absent || 0}</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-amber-700 uppercase">{tStatus('Late')}</p>
            <p className="text-2xl font-extrabold text-amber-900 font-display">{summary.Late || 0}</p>
          </div>
          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-sky-700 uppercase">{tStatus('Permission')}</p>
            <p className="text-2xl font-extrabold text-sky-900 font-display">{summary.Permission || 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('common.date')}</th>
                  <th className="px-4 py-3 text-left">{t('common.student')}</th>
                  <th className="px-4 py-3 text-left">{t('common.class')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-left">{t('common.remarks')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3 text-slate-700">{formatDate(r.date, lang)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.studentId?.fullName}</td>
                    <td className="px-4 py-3 text-slate-600">{r.classId?.className}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">{t('parentPortal.noAttMonth')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
