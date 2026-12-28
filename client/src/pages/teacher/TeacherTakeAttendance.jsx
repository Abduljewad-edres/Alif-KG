import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import EthiopianDatePicker from '../../components/EthiopianDatePicker';
import api from '../../services/api';
import { getTodayIsoUTC } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

function buildRowsForClass(cls) {
  if (!cls) return [];
  return (cls.studentIds || []).map((s) => ({
    studentId: s._id,
    studentCode: s.studentId,
    fullName: s.fullName,
    status: 'Present',
    remarks: '',
  }));
}

export default function TeacherTakeAttendance() {
  const { t, tStatus } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialClassParam = searchParams.get('classId') || '';
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(initialClassParam);
  const [date, setDate] = useState(getTodayIsoUTC());
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;
    api.get('/teacher/classes').then((res) => {
      if (ignore) return;
      const clsList = res.data.classes || [];
      setClasses(clsList);
      const effectiveId = initialClassParam || clsList[0]?._id || '';
      setSelectedClassId(effectiveId);
      const cls = clsList.find((c) => c._id === effectiveId);
      setRows(buildRowsForClass(cls));
    });
    return () => {
      ignore = true;
    };
  }, [initialClassParam]);

  function handleClassChange(newClassId) {
    setSelectedClassId(newClassId);
    const cls = classes.find((c) => c._id === newClassId);
    setRows(buildRowsForClass(cls));
    setMsg('');
    setError('');
  }

  function updateRow(idx, field, val) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/attendance', {
        classId: selectedClassId,
        date,
        records: rows.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          remarks: r.remarks,
        })),
      });
      setMsg(res.data.message);
      if (res.data.errors?.length > 0) {
        setError(res.data.errors.map((er) => er.message).join(' | '));
      }
    } catch (err) {
      setError(err.response?.data?.message || t('teacherPortal.submitFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout title={t('teacherPortal.takeAttTitle')}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('teacherPortal.assignedClassLabel')}</label>
            <select
              value={selectedClassId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              {classes.map((c) => (
                <option key={c._id} value={c._id}>{c.className}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              {t('teacherPortal.attDateLabel')}
            </label>
            <EthiopianDatePicker required value={date} onChange={setDate} />
          </div>
        </div>

        {msg && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('common.student')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-left">{t('common.remarks')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, idx) => (
                  <tr key={r.studentId}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-400">{r.studentCode}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {['Present', 'Absent', 'Late', 'Permission'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateRow(idx, 'status', st)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                              r.status === st
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {tStatus(st)}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={r.remarks}
                        onChange={(e) => updateRow(idx, 'remarks', e.target.value)}
                        placeholder={t('teacherPortal.remarksPlaceholder')}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                      />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-slate-400">{t('teacherPortal.noActiveStudents')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {rows.length > 0 && (
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting ? t('common.submitting') : t('teacherPortal.submitAttendance')}
              </button>
            </div>
          )}
        </div>
      </form>
    </DashboardLayout>
  );
}
