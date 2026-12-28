import { useEffect, useState } from 'react';
import { Coins, History } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { formatDate, formatETB } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminFees() {
  const { lang, t } = useLanguage();
  const [fee, setFee] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    api.get('/fees').then((res) => {
      if (ignore) return;
      setFee(res.data.fee);
      setAmount(res.data.fee.amount);
    });
    return () => {
      ignore = true;
    };
  }, []);

  async function handleUpdate(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      const res = await api.put('/fees', { amount: Number(amount), note });
      setFee(res.data.fee);
      setNote('');
      setMsg(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || t('fees.updateFailed'));
    }
  }

  return (
    <DashboardLayout title={t('fees.pageTitle')}>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">{t('fees.currentFee')}</p>
              <p className="text-3xl font-extrabold text-slate-900 font-display">
                {fee ? formatETB(fee.amount, lang) : '...'}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 bg-amber-50 border border-amber-200 rounded-xl p-3">
            {t('fees.policyNote')}
          </p>

          {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{msg}</div>}
          {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('fees.newFeeLabel')}</label>
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('fees.reasonLabel')}</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('fees.reasonPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
              {t('fees.updateBtn')}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-slate-500" />
            <h2 className="text-lg font-bold text-slate-900 font-display">{t('fees.auditTitle')}</h2>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {(fee?.history || []).map((h, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {formatETB(h.previousAmount || 0, lang)} → {formatETB(h.newAmount, lang)}
                  </p>
                  <p className="text-xs text-slate-500">{h.note || t('fees.feeUpdatedFallback')}</p>
                </div>
                <span className="text-xs text-slate-400">{formatDate(h.updatedAt, lang)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
