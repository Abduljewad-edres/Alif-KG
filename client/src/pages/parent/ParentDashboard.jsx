import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, CreditCard, CalendarCheck, Bell, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDate, formatETB, getMonthName } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentDashboard() {
  const { lang, t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/parent')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title={t('parentPortal.dashboardTitle')}>
        <div className="p-8 text-center text-slate-500">{t('parentPortal.loading')}</div>
      </DashboardLayout>
    );
  }

  const unpaidTotal = (data?.unpaidInvoices || []).reduce((sum, i) => sum + (i.balance || 0), 0);
  const rel = data?.parent?.relationship;

  return (
    <DashboardLayout title={t('parentPortal.dashboardTitle')}>
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-600">{data?.parent?.parentId}</p>
            <h2 className="text-xl font-extrabold text-slate-900 font-display">
              {t('parentPortal.welcome', { name: data?.parent?.userId?.fullName || '' })}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {(rel && t(`relationships.${rel}`)) || rel} • {data?.parent?.userId?.phone}
            </p>
          </div>
          <Link
            to="/parent/payments"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            {t('parentPortal.payMonthlyFees')} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title={t('parentPortal.registeredChildren')} value={data?.children?.length || 0} icon={GraduationCap} accent="emerald" />
          <StatCard
            title={t('parentPortal.outstandingInvoices')}
            value={data?.unpaidInvoices?.length || 0}
            subtitle={formatETB(unpaidTotal, lang)}
            icon={CreditCard}
            accent={unpaidTotal > 0 ? 'rose' : 'emerald'}
          />
          <StatCard
            title={t('parentPortal.recentAttendance')}
            value={data?.recentAttendance?.length || 0}
            subtitle={t('parentPortal.latestDays')}
            icon={CalendarCheck}
            accent="sky"
          />
          <StatCard
            title={t('parentPortal.unreadNotifications')}
            value={data?.unreadNotifications || 0}
            icon={Bell}
            accent="amber"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 font-display">{t('parentPortal.childrenFeesTitle')}</h3>
            <div className="space-y-3">
              {(data?.children || []).map((child) => {
                const inv = (data?.currentMonthInvoices || []).find(
                  (i) => String(i.studentId?._id || i.studentId) === String(child._id)
                );
                return (
                  <div key={child._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{child.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {child.studentId} • {child.classId?.className || t('students.unassigned')}
                      </p>
                    </div>
                    <div className="text-right">
                      {inv ? (
                        <>
                          <StatusBadge status={inv.status} />
                          <p className="text-xs font-semibold text-slate-700 mt-1">
                            {getMonthName(inv.month, lang)} {inv.year} {t('common.ecSuffix')}: {formatETB(inv.totalAmount, lang)}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">{t('parentPortal.noInvoiceThisMonth')}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 font-display">{t('parentPortal.recentAttendanceUpdates')}</h3>
            <div className="space-y-2.5">
              {(data?.recentAttendance || []).map((a) => (
                <div key={a._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{a.studentId?.fullName}</p>
                    <p className="text-xs text-slate-500">{formatDate(a.date, lang)} • {a.classId?.className}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
              {(!data?.recentAttendance || data.recentAttendance.length === 0) && (
                <p className="text-sm text-slate-400 text-center py-6">{t('parentPortal.noAttendanceYet')}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
