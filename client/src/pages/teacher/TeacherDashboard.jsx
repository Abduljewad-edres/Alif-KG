import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, CalendarCheck, BarChart2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDate } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function TeacherDashboard() {
  const { lang, t, tStatus } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/teacher')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title={t('teacherPortal.dashboardTitle')}>
        <div className="p-8 text-center text-slate-500">{t('teacherPortal.loading')}</div>
      </DashboardLayout>
    );
  }

  const today = data?.todaySummary || {};
  const monthly = data?.monthlyStats || {};

  return (
    <DashboardLayout title={t('teacherPortal.dashboardTitle')}>
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-600">{data?.teacher?.teacherId}</p>
            <h2 className="text-xl font-extrabold text-slate-900 font-display">
              {t('teacherPortal.welcome', { name: data?.teacher?.userId?.fullName || '' })}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {data?.teacher?.qualification || t('teacherPortal.defaultQual')} • {data?.teacher?.userId?.email}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500">{t('teacherPortal.assignedClasses')}</span>
            <p className="font-bold text-slate-900">
              {(data?.classes || []).map((c) => c.className).join(', ') || t('teacherPortal.noneAssigned')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title={t('teacherPortal.assignedClasses')} value={data?.classes?.length || 0} icon={BookOpen} accent="emerald" />
          <StatCard title={t('teacherPortal.totalStudents')} value={data?.totalStudents || 0} icon={GraduationCap} accent="amber" />
          <StatCard
            title={t('teacherPortal.todaysAttendance')}
            value={t('adminDashboard.presentCount', { count: today.Present || 0 })}
            subtitle={`${tStatus('Absent')}: ${today.Absent || 0} • ${tStatus('Late')}: ${today.Late || 0}`}
            icon={CalendarCheck}
            accent="sky"
          />
          <StatCard
            title={t('teacherPortal.thirtyDayRecords')}
            value={monthly.total || 0}
            subtitle={`${tStatus('Present')}: ${monthly.Present || 0} • ${tStatus('Absent')}: ${monthly.Absent || 0}`}
            icon={BarChart2}
            accent="indigo"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 font-display mb-4">{t('teacherPortal.recentAttendance')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="pb-2">{t('common.date')}</th>
                  <th className="pb-2">{t('common.student')}</th>
                  <th className="pb-2">{t('common.class')}</th>
                  <th className="pb-2">{t('common.status')}</th>
                  <th className="pb-2">{t('common.remarks')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentRecords || []).map((r) => (
                  <tr key={r._id}>
                    <td className="py-2.5 text-slate-600">{formatDate(r.date, lang)}</td>
                    <td className="py-2.5 font-semibold text-slate-900">{r.studentId?.fullName}</td>
                    <td className="py-2.5 text-slate-600">{r.classId?.className}</td>
                    <td className="py-2.5"><StatusBadge status={r.status} /></td>
                    <td className="py-2.5 text-xs text-slate-500">{r.remarks || '—'}</td>
                  </tr>
                ))}
                {(!data?.recentRecords || data.recentRecords.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">{t('teacherPortal.noAttendanceYet')}</td>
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
