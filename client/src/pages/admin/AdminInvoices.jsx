import { useEffect, useState } from 'react';
import { FilePlus2, Search } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EthiopianDatePicker from '../../components/EthiopianDatePicker';
import api from '../../services/api';
import { formatDate, formatETB, getCurrentEthiopianDate, getMonthName } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminInvoices() {
  const { lang, t, tStatus } = useLanguage();
  const etNow = getCurrentEthiopianDate(lang);
  const [invoices, setInvoices] = useState([]);
  const [students, setStudents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [genOpen, setGenOpen] = useState(false);
  const [month, setMonth] = useState(etNow.month);
  const [year, setYear] = useState(etNow.year);
  const [dueDate, setDueDate] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [msg, setMsg] = useState('');
  const [tick, setTick] = useState(0);

  const fetchAll = () => {
    setAppliedSearch(search);
    setTick((tk) => tk + 1);
  };

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/invoices', { params: { status: statusFilter, search: appliedSearch } }),
      api.get('/students', { params: { status: 'active' } }),
    ]).then(([invRes, stuRes]) => {
      if (ignore) return;
      setInvoices(invRes.data.invoices);
      setStudents(stuRes.data.students);
    });
    return () => {
      ignore = true;
    };
  }, [statusFilter, appliedSearch, tick]);

  async function handleGenerate(e) {
    e.preventDefault();
    const res = await api.post('/invoices/generate', {
      month: Number(month),
      year: Number(year),
      dueDate: dueDate || undefined,
      studentIds: selectedStudents.length > 0 ? selectedStudents : undefined,
    });
    setMsg(res.data.message);
    setGenOpen(false);
    setSelectedStudents([]);
    fetchAll();
  }

  function toggleStudent(id) {
    setSelectedStudents((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  return (
    <DashboardLayout title={t('invoices.pageTitle')}>
      <div className="space-y-5">
        {msg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {msg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                placeholder={t('invoices.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
              <option value="">{t('students.allStatuses')}</option>
              <option value="Unpaid">{tStatus('Unpaid')}</option>
              <option value="Pending">{tStatus('Pending')}</option>
              <option value="Paid">{tStatus('Paid')}</option>
            </select>
            <button onClick={fetchAll} className="px-3.5 py-2 rounded-xl bg-slate-100 text-sm font-semibold">{t('common.filter')}</button>
          </div>
          <button
            onClick={() => setGenOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <FilePlus2 className="w-4 h-4" /> {t('invoices.generateBtn')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('invoices.colInvoice')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colStudent')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colPeriod')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colTotal')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colBalance')}</th>
                  <th className="px-4 py-3 text-left">{t('invoices.colDueDate')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {inv.studentId?.fullName}
                      <span className="block text-xs text-slate-400">{inv.studentId?.studentId}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {getMonthName(inv.month, lang)} {inv.year} {t('common.ecSuffix')}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatETB(inv.totalAmount, lang)}</td>
                    <td className="px-4 py-3 font-semibold text-rose-600">{formatETB(inv.balance, lang)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(inv.dueDate, lang)}</td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal isOpen={genOpen} onClose={() => setGenOpen(false)} title={t('invoices.modalTitle')} maxWidth="max-w-lg">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('invoices.ethMonth')}</label>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                {Array.from({ length: 13 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>{getMonthName(m, lang)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('invoices.ethYear')}</label>
              <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('invoices.dueDateLabel')}</label>
            <EthiopianDatePicker allowEmpty value={dueDate} onChange={setDueDate} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              {t('invoices.selectStudentsLabel')}
            </label>
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1">
              {students.map((s) => (
                <label key={s._id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selectedStudents.includes(s._id)} onChange={() => toggleStudent(s._id)} />
                  <span>{s.fullName} ({s.studentId})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setGenOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">{t('common.cancel')}</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">{t('invoices.submitGenerate')}</button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
