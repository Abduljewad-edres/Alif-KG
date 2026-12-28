import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Receipt } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { formatDate } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentNotifications() {
  const { lang, t } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [tick, setTick] = useState(0);

  const fetchNotifications = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    api.get('/notifications').then((res) => {
      if (!ignore) setNotifications(res.data.notifications || []);
    });
    return () => {
      ignore = true;
    };
  }, [tick]);

  async function markRead(id) {
    await api.put(`/notifications/${id}/read`);
    fetchNotifications();
  }

  async function markAllRead() {
    await api.put('/notifications/read-all');
    fetchNotifications();
  }

  return (
    <DashboardLayout title={t('parentPortal.notificationsTitle')}>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 max-w-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-600" /> {t('parentPortal.alertsReceipts')}
          </h2>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline"
          >
            <CheckCheck className="w-4 h-4" /> {t('parentPortal.markAllRead')}
          </button>
        </div>

        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markRead(n._id)}
              className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                n.isRead ? 'bg-slate-50 border-slate-100' : 'bg-amber-50/70 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm text-slate-900">{n.title}</p>
                <span className="text-xs text-slate-400">{formatDate(n.createdAt, lang)}</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              {n.type === 'payment' && n.title?.toLowerCase().includes('paid receipt') && (
                <Link
                  to="/parent/payment-history"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Receipt className="w-3.5 h-3.5" /> {t('parentPortal.viewPaidReceipt')}
                </Link>
              )}
            </div>
          ))}
          {notifications.length === 0 && (
            <p className="text-center text-slate-400 py-8 text-sm">{t('parentPortal.noNotifications')}</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
