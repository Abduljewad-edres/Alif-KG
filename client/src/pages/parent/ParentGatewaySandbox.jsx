import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { formatETB } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentGatewaySandbox() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state || {};
  const { payment, checkout, invoice } = state;

  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  if (!payment || !checkout) {
    return (
      <DashboardLayout title={t('parentPortal.payOnline')}>
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 max-w-lg mx-auto">
          <p className="text-slate-600 text-sm">{t('parentPortal.gatewayNoSession')}</p>
          <button
            onClick={() => navigate('/parent/payments')}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
          >
            {t('parentPortal.gatewayBack')}
          </button>
        </div>
      </DashboardLayout>
    );
  }

  async function simulateConfirm() {
    setError('');
    setProcessing(true);
    try {
      await api.post('/payments/webhook', {
        provider: checkout.provider,
        paymentId: payment.paymentId,
        transactionReference: checkout.transactionReference,
        amount: payment.amount,
        status: 'Paid',
        signature: checkout.sandboxSignaturePreview,
      });
      setStatusMsg(t('parentPortal.gatewayConfirmedMsg'));
      setTimeout(() => navigate('/parent/payment-history'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || t('parentPortal.gatewayFailedMsg'));
    } finally {
      setProcessing(false);
    }
  }

  return (
    <DashboardLayout title={t('parentPortal.gatewayTitle', { provider: checkout.provider })}>
      <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg p-7 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 font-display">
              {t('parentPortal.gatewayTitle', { provider: checkout.provider })}
            </h2>
            <p className="text-xs text-slate-500">{t('parentPortal.gatewaySubtitle')}</p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 space-y-2 text-sm border border-slate-200/80">
          <div className="flex justify-between">
            <span className="text-slate-500">{t('receipt.invoiceNumber')}</span>
            <span className="font-bold text-slate-900">{invoice?.invoiceNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{t('parentPortal.gatewayPaymentId')}</span>
            <span className="font-mono text-xs font-bold text-slate-900">{payment.paymentId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{t('receipt.transactionRef')}</span>
            <span className="font-mono text-xs text-slate-800">{checkout.transactionReference}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-200">
            <span className="font-bold text-slate-700">{t('parentPortal.gatewayTotalDue')}</span>
            <span className="text-lg font-extrabold text-emerald-700 font-display">
              {formatETB(payment.amount, lang)}
            </span>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {statusMsg}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={processing}
            onClick={simulateConfirm}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {processing
              ? t('parentPortal.gatewayVerifying')
              : t('parentPortal.gatewayAuthorize', { amount: formatETB(payment.amount, lang) })}
          </button>

          <button
            type="button"
            onClick={() => navigate('/parent/payments')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" /> {t('parentPortal.gatewayReturn')}
          </button>

          <div className="flex items-center gap-2 text-[11px] text-slate-400 justify-center pt-1">
            <XCircle className="w-3.5 h-3.5" />
            <span>{t('parentPortal.gatewayNote')}</span>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
