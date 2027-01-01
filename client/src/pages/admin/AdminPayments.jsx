import { useEffect, useState } from 'react';
import { Check, X, Receipt, RotateCcw, ExternalLink, Eye } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import ReceiptModal from '../../components/ReceiptModal';
import api from '../../services/api';
import { formatDate, formatETB, resolveFileUrl } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminPayments() {
  const { lang, t, tStatus } = useLanguage();
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');

  const [proofTarget, setProofTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [msg, setMsg] = useState('');
  const [tick, setTick] = useState(0);

  const fetchPayments = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    api
      .get('/payments/history', {
        params: { status: statusFilter, method: methodFilter },
      })
      .then((res) => {
        if (!ignore) setPayments(res.data.payments);
      });
    return () => {
      ignore = true;
    };
  }, [statusFilter, methodFilter, tick]);

  async function handleApprove(p) {
    if (
      !window.confirm(
        t('adminPayments.confirmApprove', {
          method: p.method,
          id: p.paymentId,
          amount: formatETB(p.amount, lang),
        })
      )
    ) {
      return;
    }
    const res = await api.put(`/payments/${p._id}/verify`, { action: 'approve' });
    setMsg(res.data.message);
    setProofTarget(null);
    fetchPayments();
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    const res = await api.put(`/payments/${rejectTarget._id}/verify`, {
      action: 'reject',
      rejectionReason,
    });
    setMsg(res.data.message);
    setRejectTarget(null);
    setProofTarget(null);
    setRejectionReason('');
    fetchPayments();
  }

  async function handleRefund(p) {
    const reason = window.prompt(t('adminPayments.refundPrompt'));
    if (reason === null) return;
    const res = await api.put(`/payments/${p._id}/refund`, { reason });
    setMsg(res.data.message);
    fetchPayments();
  }

  async function openReceipt(p) {
    const res = await api.get(`/payments/${p._id}/receipt`);
    setReceipt(res.data.receipt);
  }

  const isPdf = (url) => String(url || '').toLowerCase().endsWith('.pdf');

  return (
    <DashboardLayout title={t('adminPayments.pageTitle')}>
      <div className="space-y-5">
        {msg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {msg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="">{t('adminPayments.allStatuses')}</option>
            <option value="Pending">{t('adminPayments.pendingVerif')}</option>
            <option value="Paid">{tStatus('Paid')}</option>
            <option value="Rejected">{tStatus('Rejected')}</option>
            <option value="Failed">{tStatus('Failed')}</option>
            <option value="Refunded">{tStatus('Refunded')}</option>
          </select>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="">{t('adminPayments.allMethods')}</option>
            <option value="Online">{t('adminPayments.onlineMethods')}</option>
            <option value="Manual">{t('adminPayments.manualMethod')}</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('adminPayments.colPaymentId')}</th>
                  <th className="px-4 py-3 text-left">{t('adminPayments.colStudentInv')}</th>
                  <th className="px-4 py-3 text-left">{t('adminPayments.colMethodReceipt')}</th>
                  <th className="px-4 py-3 text-left">{t('common.amount')}</th>
                  <th className="px-4 py-3 text-left">{t('common.date')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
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
                      <p className="font-mono text-slate-500">
                        {p.transactionReference || t('adminPayments.noRef')}
                      </p>
                      {p.paymentProof && (
                        <button
                          type="button"
                          onClick={() => setProofTarget(p)}
                          className="inline-flex items-center gap-1 text-sky-700 font-semibold hover:underline mt-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> {t('adminPayments.viewUploadedReceipt')}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{formatETB(p.amount, lang)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(p.paymentDate || p.createdAt, lang)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                      {p.rejectionReason && (
                        <p className="text-[11px] text-rose-600 mt-1 max-w-[160px]">
                          {p.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {p.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5" /> {t('adminPayments.approve')}
                          </button>
                          <button
                            onClick={() => setRejectTarget(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                          >
                            <X className="w-3.5 h-3.5" /> {t('adminPayments.reject')}
                          </button>
                        </>
                      )}
                      {p.status === 'Paid' && (
                        <>
                          <button
                            onClick={() => openReceipt(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                          >
                            <Receipt className="w-3.5 h-3.5" /> {t('adminPayments.paidReceipt')}
                          </button>
                          <button
                            onClick={() => handleRefund(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-purple-700 hover:bg-purple-50 text-xs font-semibold"
                            title={t('adminPayments.markRefunded')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {t('adminPayments.noPayments')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(proofTarget)}
        onClose={() => setProofTarget(null)}
        title={t('adminPayments.previewTitle', { id: proofTarget?.paymentId || '' })}
        maxWidth="max-w-xl"
      >
        {proofTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">{t('common.student')}</span>
                <strong className="text-slate-900">{proofTarget.studentId?.fullName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">{t('common.method')}</span>
                <strong className="text-slate-900">
                  {proofTarget.method} • {proofTarget.provider}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">{t('adminPayments.transRef')}</span>
                <strong className="font-mono text-slate-900">
                  {proofTarget.transactionReference || '—'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">{t('common.amount')}</span>
                <strong className="text-emerald-700">{formatETB(proofTarget.amount, lang)}</strong>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center min-h-[220px]">
              {isPdf(proofTarget.paymentProof) ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">{t('adminPayments.pdfTitle')}</p>
                  <a
                    href={resolveFileUrl(proofTarget.paymentProof)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
                  >
                    {t('adminPayments.openPdf')} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <img
                  src={resolveFileUrl(proofTarget.paymentProof)}
                  alt="Uploaded payment receipt"
                  className="max-h-[400px] w-auto object-contain"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <a
                href={resolveFileUrl(proofTarget.paymentProof)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
              >
                {t('adminPayments.openFullFile')} <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="flex gap-2">
                {proofTarget.status === 'Pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setRejectTarget(proofTarget)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                      <X className="w-4 h-4" /> {t('adminPayments.reject')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(proofTarget)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <Check className="w-4 h-4" /> {t('adminPayments.approveSend')}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setProofTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={t('adminPayments.rejectTitle')}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <p className="text-sm text-slate-600">
            {t('adminPayments.rejectDesc', { id: rejectTarget?.paymentId })}
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              {t('adminPayments.rejectReasonLabel')}
            </label>
            <textarea
              required
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={t('adminPayments.rejectPlaceholder')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
            >
              {t('adminPayments.confirmReject')}
            </button>
          </div>
        </form>
      </Modal>

      <ReceiptModal isOpen={Boolean(receipt)} onClose={() => setReceipt(null)} receipt={receipt} />
    </DashboardLayout>
  );
}
