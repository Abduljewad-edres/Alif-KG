import { useEffect, useState } from 'react';
import { Send, Bell, CheckCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { formatDate } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminNotifications() {
  const { lang, t } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('parent');
  const [type, setType] = useState('announcement');
  const [feedback, setFeedback] = useState('');
  const [tick, setTick] = useState(0);

  const fetchNotifications = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    api.get('/notifications').then((res) => {
      if (!ignore) setNotifications(res.data.notifications);
    });
    return () => {
      ignore = true;
    };
  }, [tick]);

  async function handleSend(e) {
    e.preventDefault();
    const res = await api.post('/notifications/announce', { title, message, targetRole, type });
    setFeedback(res.data.message);
    setTitle('');
    setMessage('');
    fetchNotifications();
  }

  async function markAllRead() {
    await api.put('/notifications/read-all');
    fetchNotifications();
  }

  return (
    <DashboardLayout title={t('adminNotifications.pageTitle')}>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-slate-900 font-display">{t('adminNotifications.broadcastTitle')}</h2>
          {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm">{feedback}</div>}
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('adminNotifications.audience')}</label>
              <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="parent">{t('adminNotifications.allParents')}</option>
                <option value="teacher">{t('adminNotifications.allTeachers')}</option>
                <option value="all">{t('adminNotifications.everyone')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('adminNotifications.type')}</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="announcement">{t('adminNotifications.announcement')}</option>
                <option value="invoice">{t('adminNotifications.feeReminder')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('adminNotifications.titleLabel')}</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('adminNotifications.messageLabel')}</label>
              <textarea required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
              <Send className="w-4 h-4" /> {t('adminNotifications.sendBtn')}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
              <Bell className="w-5 h-5 text-emerald-600" /> {t('adminNotifications.inboxTitle')}
            </h2>
            <button onClick={markAllRead} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline">
              <CheckCheck className="w-4 h-4" /> {t('adminNotifications.markAllRead')}
            </button>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {notifications.map((n) => (
              <div key={n._id} className={`p-3.5 rounded-xl border ${n.isRead ? 'bg-slate-50 border-slate-100' : 'bg-amber-50/60 border-amber-200'}`}>
                <div className="flex justify-between gap-2">
                  <p className="font-bold text-sm text-slate-900">{n.title}</p>
                  <span className="text-[11px] text-slate-400">{formatDate(n.createdAt, lang)}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              </div>
            ))}
            {notifications.length === 0 && <p className="text-sm text-slate-400 text-center py-8">{t('adminNotifications.noNotifications')}</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
