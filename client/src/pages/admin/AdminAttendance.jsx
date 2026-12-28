import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import EthiopianDatePicker from '../../components/EthiopianDatePicker';
import api from '../../services/api';
import { formatDate } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminAttendance() {
  const { lang, t, tStatus } = useLanguage();
  const [records, setRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/attendance', { params: { classId, date, status } }),
      api.get('/classes'),
    ]).then(([attRes, clsRes]) => {
      if (ignore) return;
      setRecords(attRes.data.attendance);
      setClasses(clsRes.data.classes);
    });
    return () => {
      ignore = true;
    };
  }, [classId, date, status, tick]);

  async function handleStatusUpdate(id, newStatus) {
    await api.put(`/attendance/${id}`, { status: newStatus });
    setTick((tk) => tk + 1);
  }

  return (
    <DashboardLayout title={t('attendance.adminTitle')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="">{t('attendance.allClasses')}</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.className}</option>
            ))}
          </select>
          <EthiopianDatePicker allowEmpty value={date} onChange={setDate} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="">{t('attendance.allStatuses')}</option>
            <option value="Present">{tStatus('Present')}</option>
            <option value="Absent">{tStatus('Absent')}</option>
            <option value="Late">{tStatus('Late')}</option>
            <option value="Permission">{tStatus('Permission')}</option>
          </select>
          {(classId || date || status) && (
            <button onClick={() => { setClassId(''); setDate(''); setStatus(''); }} className="text-xs font-bold text-slate-500 hover:text-slate-800">
              {t('common.clearFilters')}
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('attendance.colDate')}</th>
                  <th className="px-4 py-3 text-left">{t('attendance.colStudent')}</th>
                  <th className="px-4 py-3 text-left">{t('attendance.colClass')}</th>
                  <th className="px-4 py-3 text-left">{t('attendance.colStatus')}</th>
                  <th className="px-4 py-3 text-left">{t('attendance.colRemarks')}</th>
                  <th className="px-4 py-3 text-right">{t('attendance.colCorrection')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3 text-slate-700">{formatDate(r.date, lang)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {r.studentId?.fullName} <span className="text-xs text-slate-400">({r.studentId?.studentId})</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.classId?.className}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <select
                        value={r.status}
                        onChange={(e) => handleStatusUpdate(r._id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
                      >
                        <option value="Present">{tStatus('Present')}</option>
                        <option value="Absent">{tStatus('Absent')}</option>
                        <option value="Late">{tStatus('Late')}</option>
                        <option value="Permission">{tStatus('Permission')}</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">{t('attendance.noMatch')}</td>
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
