import { useEffect, useState } from 'react';
import { Receipt, CheckCircle2, ExternalLink } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import ReceiptModal from '../../components/ReceiptModal';
import api from '../../services/api';
import { formatDate, formatETB, resolveFileUrl } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentPaymentHistory() {
  const { lang, t } = useLanguage();
  const [payments, setPayments] = useState([]);
  const [children, setChildren] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    api.get('/parent/children').then((res) => setChildren(res.data.children || []));
  }, []);

  useEffect(() => {
    api
      .get('/payments/history', { params: { studentId: studentId || undefined } })
      .then((res) => setPayments(res.data.payments || []));
  }, [studentId]);

  async function viewReceipt(paymentId) {
    const res = await api.get(`/payments/${paymentId}/receipt`);
    setReceipt(res.data.receipt);
  }

  return (
    <DashboardLayout title={t('parentPortal.historyTitle')}>
      <div className="space-y-5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="">{t('parentPortal.allMyChildren')}</option>
            {children.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">{t('parentPortal.historyHint')}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('adminPayments.colPaymentId')}</th>
                  <th className="px-4 py-3 text-left">{t('parentPortal.colChildInv')}</th>
                  <th className="px-4 py-3 text-left">{t('parentPortal.colMethodProof')}</th>
                  <th className="px-4 py-3 text-left">{t('common.amount')}</th>
                  <th className="px-4 py-3 text-left">{t('common.date')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('parentPortal.colOfficialReceipt')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                      {p.paymentId}
                      {p.receiptNumber && (
                        <span className="block text-[10px] text-emerald-600">{p.receiptNumber}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{p.studentId?.fullName}</p>
                      <p className="text-xs text-slate-500">{p.invoiceId?.invoiceNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      <p className="font-semibold">
                        {p.method} • {p.provider}
                      </p>
                      <p className="font-mono text-slate-400">{p.transactionReference || '—'}</p>
                      {p.paymentProof && (
                        <a
                          href={resolveFileUrl(p.paymentProof)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-sky-600 hover:underline mt-0.5"
                        >
                          {t('parentPortal.myUploadedReceipt')} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{formatETB(p.amount, lang)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(p.paidAt || p.paymentDate || p.createdAt, lang)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                      {p.status === 'Paid' && p.verifiedBy && (
                        <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold mt-1">
                          <CheckCircle2 className="w-3 h-3" />{' '}
                          {t('parentPortal.approvedBy', { name: p.verifiedBy.fullName })}
                        </span>
                      )}
                      {p.rejectionReason && (
                        <p className="text-[11px] text-rose-600 mt-1">{p.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.status === 'Paid' ? (
                        <button
                          onClick={() => viewReceipt(p._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs"
                        >
                          <Receipt className="w-3.5 h-3.5" /> {t('parentPortal.viewPaidReceipt')}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {p.status === 'Pending' ? t('parentPortal.pendingAdminApproval') : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {t('parentPortal.noPaymentHistory')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ReceiptModal isOpen={Boolean(receipt)} onClose={() => setReceipt(null)} receipt={receipt} />
    </DashboardLayout>
  );
}
