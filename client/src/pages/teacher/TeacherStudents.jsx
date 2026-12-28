import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDate } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function TeacherStudents() {
  const { lang, t } = useLanguage();
  const [students, setStudents] = useState([]);

  useEffect(() => {
    api.get('/students').then((res) => setStudents(res.data.students));
  }, []);

  return (
    <DashboardLayout title={t('teacherPortal.myStudentsTitle')}>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3 text-left">{t('common.student')}</th>
                <th className="px-4 py-3 text-left">{t('common.class')}</th>
                <th className="px-4 py-3 text-left">{t('students.colGenderDob')}</th>
                <th className="px-4 py-3 text-left">{t('teacherPortal.colMedical')}</th>
                <th className="px-4 py-3 text-left">{t('teacherPortal.colEmergency')}</th>
                <th className="px-4 py-3 text-left">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s._id} className="hover:bg-amber-50/30">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{s.fullName}</p>
                    <p className="text-xs text-slate-500">{s.studentId}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700">{s.classId?.className}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {s.gender === 'Male' ? t('common.male') : t('common.female')} • {formatDate(s.dateOfBirth, lang)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{s.medicalNotes || t('common.none')}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {s.emergencyContact?.name ? `${s.emergencyContact.name} (${s.emergencyContact.phone})` : '—'}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">{t('teacherPortal.noStudentsInClasses')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
