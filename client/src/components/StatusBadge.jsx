import { useLanguage } from '../hooks/useLanguage';

const VARIANT_MAP = {
  Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Present: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Late: 'bg-amber-100 text-amber-800 border-amber-200',
  Permission: 'bg-sky-100 text-sky-800 border-sky-200',
  Unpaid: 'bg-rose-100 text-rose-800 border-rose-200',
  Absent: 'bg-rose-100 text-rose-800 border-rose-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  Failed: 'bg-rose-100 text-rose-800 border-rose-200',
  archived: 'bg-slate-100 text-slate-700 border-slate-200',
  inactive: 'bg-slate-100 text-slate-700 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-700 border-slate-200',
  Refunded: 'bg-purple-100 text-purple-800 border-purple-200',
};

export default function StatusBadge({ status }) {
  const { tStatus } = useLanguage();
  const cls = VARIANT_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {tStatus(status)}
    </span>
  );
}
