import { useEffect, useState } from 'react';
import {
  GraduationCap,
  UserCheck,
  Users,
  BookOpen,
  CalendarCheck,
  Coins,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDate, formatETB, getMonthName } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminDashboard() {
  const { lang, t, tRole } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/admin')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title={t('adminDashboard.title')}>
        <div className="p-8 text-center text-slate-500">{t('adminDashboard.loading')}</div>
      </DashboardLayout>
    );
  }

  const s = data?.stats || {};
  const todayAtt = s.todayAttendance || {};
  const fin = s.financials || {};

  return (
    <DashboardLayout title={t('adminDashboard.title')}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard title={t('adminDashboard.activeStudents')} value={s.totalStudents ?? 0} icon={GraduationCap} accent="emerald" />
          <StatCard title={t('adminDashboard.registeredTeachers')} value={s.totalTeachers ?? 0} icon={UserCheck} accent="amber" />
          <StatCard title={t('adminDashboard.registeredParents')} value={s.totalParents ?? 0} icon={Users} accent="sky" />
          <StatCard title={t('adminDashboard.activeClasses')} value={s.totalActiveClasses ?? 0} icon={BookOpen} accent="indigo" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title={t('adminDashboard.todaysAttendance')}
            value={t('adminDashboard.presentCount', { count: todayAtt.Present || 0 })}
            subtitle={t('adminDashboard.attBreakdown', {
              absent: todayAtt.Absent || 0,
              late: todayAtt.Late || 0,
              permission: todayAtt.Permission || 0,
            })}
            icon={CalendarCheck}
            accent="emerald"
          />
          <StatCard
            title={t('adminDashboard.expectedFees')}
            value={formatETB(fin.expectedFees, lang)}
            subtitle={t('adminDashboard.billingPeriod', {
              month: getMonthName(s.currentMonth, lang),
              year: s.currentYear,
            })}
            icon={Coins}
            accent="indigo"
          />
          <StatCard
            title={t('adminDashboard.confirmedPayments')}
            value={formatETB(fin.confirmedPayments, lang)}
            subtitle={t('adminDashboard.verifiedSettled')}
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            title={t('adminDashboard.outstandingBalance')}
            value={formatETB(fin.outstandingPayments, lang)}
            subtitle={t('adminDashboard.pendingVerificationSub', { count: s.pendingManualPayments || 0 })}
            icon={AlertTriangle}
            accent="rose"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 font-display mb-4">
              {t('adminDashboard.recentPayments')}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                    <th className="pb-2">{t('common.student')}</th>
                    <th className="pb-2">{t('common.method')}</th>
                    <th className="pb-2">{t('common.amount')}</th>
                    <th className="pb-2">{t('common.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.recentPayments || []).map((p) => (
                    <tr key={p._id}>
                      <td className="py-2.5 font-medium text-slate-900">
                        {p.studentId?.fullName || '—'}
                        <span className="block text-[11px] text-slate-400">
                          {p.invoiceId?.invoiceNumber}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-600">{p.provider}</td>
                      <td className="py-2.5 font-semibold text-slate-900">{formatETB(p.amount, lang)}</td>
                      <td className="py-2.5">
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  ))}
                  {(!data?.recentPayments || data.recentPayments.length === 0) && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        {t('adminDashboard.noPayments')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 font-display mb-4">
              {t('adminDashboard.recentActivities')}
            </h2>
            <div className="space-y-3">
              {(data?.recentActivities || []).map((act) => (
                <div
                  key={act._id}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">{act.description}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {act.userId?.fullName} ({tRole(act.userId?.role)})
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    {formatDate(act.createdAt, lang)}
                  </span>
                </div>
              ))}
              {(!data?.recentActivities || data.recentActivities.length === 0) && (
                <p className="text-sm text-slate-400 text-center py-6">
                  {t('adminDashboard.noActivities')}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
