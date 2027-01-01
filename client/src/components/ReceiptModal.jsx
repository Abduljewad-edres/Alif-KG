import { Printer, CheckCircle2, ExternalLink } from 'lucide-react';
import Modal from './Modal';
import SchoolLogo from './SchoolLogo';
import { formatDate, formatETB, resolveFileUrl } from '../utils/format';
import { useLanguage } from '../hooks/useLanguage';

export default function ReceiptModal({ isOpen, onClose, receipt }) {
  const { lang, t, tStatus } = useLanguage();
  if (!receipt) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('receipt.title')} maxWidth="max-w-xl">
      <div className="space-y-5" id="printable-receipt">
        <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-4">
          <div className="flex items-center gap-3">
            <SchoolLogo size="lg" className="rounded-2xl" />
            <div>
              <h4 className="text-lg font-extrabold text-slate-900 font-display">
                {t('brand.fullName')}
              </h4>
              <p className="text-xs text-slate-500">
                {receipt.sentByAdmin
                  ? t('receipt.issuedBy', { name: receipt.verifiedBy })
                  : t('receipt.defaultSubtitle')}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" /> {tStatus(receipt.status)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200/80">
          <div>
            <p className="text-xs text-slate-500">{t('receipt.receiptNumber')}</p>
            <p className="font-bold text-slate-900">{receipt.receiptNumber}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.invoiceNumber')}</p>
            <p className="font-bold text-slate-900">{receipt.invoiceNumber || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.parentGuardian')}</p>
            <p className="font-semibold text-slate-900">{receipt.parentName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.studentFullName')}</p>
            <p className="font-semibold text-slate-900">
              {receipt.studentName} {receipt.studentId ? `(${receipt.studentId})` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.paymentMonth')}</p>
            <p className="font-semibold text-slate-900">{receipt.paymentMonth}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.paymentDate')}</p>
            <p className="font-semibold text-slate-900">{formatDate(receipt.paymentDate, lang)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.paymentMethod')}</p>
            <p className="font-semibold text-slate-900">{receipt.paymentMethod}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('receipt.transactionRef')}</p>
            <p className="font-mono text-xs font-semibold text-slate-900 break-all">
              {receipt.transactionReference}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-4">
          <span className="text-sm font-bold text-emerald-900">{t('receipt.totalPaid')}</span>
          <span className="text-xl font-extrabold text-emerald-700 font-display">
            {formatETB(receipt.amountPaid, lang)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2">
          <span>
            {t('receipt.approvedBy')} <strong>{receipt.verifiedBy}</strong>
            {receipt.verifiedAt ? ` (${formatDate(receipt.verifiedAt, lang)})` : ''}
          </span>
          {receipt.paymentProof && (
            <a
              href={resolveFileUrl(receipt.paymentProof)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sky-600 font-semibold hover:underline no-print"
            >
              {t('receipt.uploadedReceipt')} <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3 no-print">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
        >
          {t('common.close')}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          <Printer className="w-4 h-4" /> {t('receipt.printReceipt')}
        </button>
      </div>
    </Modal>
  );
}
