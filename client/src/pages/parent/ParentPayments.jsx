import { useEffect, useState } from 'react';
import {
  CreditCard,
  Upload,
  Smartphone,
  Building2,
  AlertCircle,
  CheckCircle2,
  Receipt,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import ReceiptModal from '../../components/ReceiptModal';
import EthiopianDatePicker from '../../components/EthiopianDatePicker';
import api from '../../services/api';
import { formatDate, formatETB, getMonthName, getTodayIsoUTC } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentPayments() {
  const { lang, t } = useLanguage();
  const [standardFee, setStandardFee] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [payMode, setPayMode] = useState('online');
  const [onlineProvider, setOnlineProvider] = useState('Telebirr');

  const [manualProvider, setManualProvider] = useState('Bank Transfer');
  const [amount, setAmount] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayIsoUTC());
  const [proofFile, setProofFile] = useState(null);

  const [receipt, setReceipt] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [tick, setTick] = useState(0);

  const fetchAll = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/fees'),
      api.get('/parent/invoices'),
      api.get('/payments/history'),
    ]).then(([feeRes, invRes, payRes]) => {
      if (ignore) return;
      setStandardFee(feeRes.data.fee);
      setInvoices(invRes.data.invoices || []);
      setPayments(payRes.data.payments || []);
    });
    return () => {
      ignore = true;
    };
  }, [tick]);

  function openPayModal(inv, mode) {
    setSelectedInvoice(inv);
    setPayMode(mode);
    setAmount(String(inv.balance));
    setTransactionReference('');
    setProofFile(null);
    setError('');
  }

  async function handleOnlinePay(e) {
    e.preventDefault();
    setError('');
    if (!proofFile) {
      setError(t('parentPortal.receiptRequiredErr'));
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('invoiceId', selectedInvoice._id);
      fd.append('provider', onlineProvider);
      fd.append('amount', String(selectedInvoice.balance));
      if (transactionReference) fd.append('transactionReference', transactionReference);
      fd.append('paymentProof', proofFile);

      const res = await api.post('/payments/online', fd);
      setMsg(res.data.message);
      setSelectedInvoice(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('parentPortal.onlineUploadFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleManualPay(e) {
    e.preventDefault();
    setError('');
    if (Number(amount) !== Number(selectedInvoice.balance)) {
      setError(
        t('parentPortal.exactAmountErr', {
          amount: formatETB(selectedInvoice.balance, lang),
        })
      );
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('invoiceId', selectedInvoice._id);
      fd.append('amount', amount);
      fd.append('provider', manualProvider);
      if (transactionReference) fd.append('transactionReference', transactionReference);
      fd.append('paymentDate', paymentDate);
      if (proofFile) fd.append('paymentProof', proofFile);

      const res = await api.post('/payments/manual', fd);
      setMsg(res.data.message);
      setSelectedInvoice(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('parentPortal.manualFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  async function openPaidReceiptForInvoice(invoiceId) {
    const paidPayment = payments.find(
      (p) => String(p.invoiceId?._id || p.invoiceId) === String(invoiceId) && p.status === 'Paid'
    );
    if (!paidPayment) return;
    const res = await api.get(`/payments/${paidPayment._id}/receipt`);
    setReceipt(res.data.receipt);
  }

  return (
    <DashboardLayout title={t('parentPortal.paymentsTitle')}>
      <div className="space-y-6">
        {standardFee && (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                {t('parentPortal.standardFeeBanner')}
              </p>
              <p className="text-2xl font-extrabold font-display mt-0.5">
                {formatETB(standardFee.amount, lang)}
              </p>
            </div>
            <p className="text-xs text-emerald-50 max-w-md">{t('parentPortal.policyBanner')}</p>
          </div>
        )}

        {msg && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 font-display">
              {t('parentPortal.childrenInvoicesTitle')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('invoices.colInvoice')}</th>
                  <th className="px-4 py-3 text-left">{t('common.student')}</th>
                  <th className="px-4 py-3 text-left">{t('common.month')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colTotal')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colBalance')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colDueDate')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('parentPortal.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {inv.studentId?.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {getMonthName(inv.month, lang)} {inv.year} {t('common.ecSuffix')}
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatETB(inv.totalAmount, lang)}</td>
                    <td className="px-4 py-3 font-bold text-rose-600">{formatETB(inv.balance, lang)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(inv.dueDate, lang)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {inv.status === 'Unpaid' ? (
                        <>
                          <button
                            onClick={() => openPayModal(inv, 'online')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            <Smartphone className="w-3.5 h-3.5" /> {t('parentPortal.payOnline')}
                          </button>
                          <button
                            onClick={() => openPayModal(inv, 'manual')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                          >
                            <Building2 className="w-3.5 h-3.5" /> {t('parentPortal.manual')}
                          </button>
                        </>
                      ) : inv.status === 'Pending' ? (
                        <span className="text-xs font-semibold text-amber-700">
                          {t('parentPortal.awaitingAdmin')}
                        </span>
                      ) : (
                        <button
                          onClick={() => openPaidReceiptForInvoice(inv._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100"
                        >
                          <Receipt className="w-3.5 h-3.5" /> {t('parentPortal.viewPaidReceipt')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      {t('parentPortal.noInvoicesYet')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={
          payMode === 'online'
            ? t('parentPortal.onlineModalTitle')
            : t('parentPortal.manualModalTitle')
        }
      >
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
              <p className="font-bold text-slate-900">
                {selectedInvoice.studentId?.fullName} — {selectedInvoice.invoiceNumber}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('parentPortal.fullAmountDue')}{' '}
                <strong className="text-emerald-700">{formatETB(selectedInvoice.balance, lang)}</strong>
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" /> <span>{error}</span>
              </div>
            )}

            {payMode === 'online' ? (
              <form onSubmit={handleOnlinePay} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                    {t('parentPortal.step1Provider')}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {['Telebirr', 'CBE Birr'].map((prov) => (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => setOnlineProvider(prov)}
                        className={`p-3.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 ${
                          onlineProvider === prov
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <CreditCard className="w-4 h-4" /> {prov}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-900">
                    {onlineProvider === 'Telebirr'
                      ? t('parentPortal.telebirrAccount')
                      : t('parentPortal.cbeAccount')}
                  </p>
                  <p>
                    {t('parentPortal.transferInstructions', {
                      amount: formatETB(selectedInvoice.balance, lang),
                      provider: onlineProvider,
                    })}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('parentPortal.step2Ref')}
                  </label>
                  <input
                    type="text"
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    placeholder={onlineProvider === 'Telebirr' ? 'e.g. TB9823412' : 'e.g. FT26351CBE'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('parentPortal.step3Upload')}
                  </label>
                  <label className="flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 text-xs text-slate-700 cursor-pointer hover:bg-emerald-50 transition-colors">
                    <Upload className="w-5 h-5 text-emerald-600" />
                    <span className="font-semibold text-center">
                      {proofFile
                        ? t('parentPortal.selectedFile', { name: proofFile.name })
                        : t('parentPortal.uploadPlaceholder', { provider: onlineProvider })}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? t('parentPortal.uploadingReceipt') : t('parentPortal.submitOnlineReceipt')}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleManualPay} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('parentPortal.amountPaidFull')}
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('common.method')}
                  </label>
                  <select
                    value={manualProvider}
                    onChange={(e) => setManualProvider(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Telebirr">Telebirr (Offline)</option>
                    <option value="CBE Birr">CBE Birr (Offline)</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('parentPortal.paymentDateEC')}
                  </label>
                  <EthiopianDatePicker required value={paymentDate} onChange={setPaymentDate} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('parentPortal.transRefLabel')}
                  </label>
                  <input
                    type="text"
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    placeholder="e.g. FT26351ABC"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('parentPortal.proofOptional')}
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 text-xs text-slate-600 cursor-pointer hover:bg-slate-50">
                    <Upload className="w-4 h-4" />
                    <span>{proofFile ? proofFile.name : t('parentPortal.proofUploadHint')}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                  >
                    {submitting ? t('common.submitting') : t('parentPortal.submitForVerification')}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      <ReceiptModal isOpen={Boolean(receipt)} onClose={() => setReceipt(null)} receipt={receipt} />
    </DashboardLayout>
  );
}
