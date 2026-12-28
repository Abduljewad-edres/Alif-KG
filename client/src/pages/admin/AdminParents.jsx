import { useEffect, useState } from 'react';
import { Plus, Pencil, UserX, Search } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';

const EMPTY = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  relationship: 'Mother',
  address: '',
  children: [],
  isActive: true,
};

export default function AdminParents() {
  const { t } = useLanguage();
  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  const fetchAll = () => {
    setAppliedSearch(search);
    setTick((tk) => tk + 1);
  };

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/parents', { params: { search: appliedSearch } }),
      api.get('/students'),
    ]).then(([pRes, sRes]) => {
      if (ignore) return;
      setParents(pRes.data.parents);
      setStudents(sRes.data.students);
    });
    return () => {
      ignore = true;
    };
  }, [appliedSearch, tick]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError('');
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setForm({
      fullName: p.userId?.fullName || '',
      email: p.userId?.email || '',
      phone: p.userId?.phone || '',
      password: '',
      relationship: p.relationship || 'Parent',
      address: p.address || '',
      children: (p.children || []).map((c) => c._id || c),
      isActive: p.userId?.isActive ?? true,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      if (editing) {
        await api.put(`/parents/${editing._id}`, payload);
      } else {
        await api.post('/parents', payload);
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('parents.saveFailed'));
    }
  }

  async function handleDeactivate(p) {
    if (!window.confirm(t('parents.confirmDeactivate', { name: p.userId?.fullName }))) return;
    await api.delete(`/parents/${p._id}`);
    fetchAll();
  }

  function toggleChild(sid) {
    setForm((prev) => ({
      ...prev,
      children: prev.children.includes(sid)
        ? prev.children.filter((id) => id !== sid)
        : [...prev.children, sid],
    }));
  }

  return (
    <DashboardLayout title={t('parents.pageTitle')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 flex-1 max-w-sm">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                placeholder={t('parents.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button onClick={fetchAll} className="px-3.5 py-2 rounded-xl bg-slate-100 text-sm font-semibold">
              {t('common.search')}
            </button>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4" /> {t('parents.registerParent')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('parents.colParent')}</th>
                  <th className="px-4 py-3 text-left">{t('teachers.colContact')}</th>
                  <th className="px-4 py-3 text-left">{t('parents.colRelationship')}</th>
                  <th className="px-4 py-3 text-left">{t('parents.colChildren')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parents.map((p) => (
                  <tr key={p._id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{p.userId?.fullName}</p>
                      <p className="text-xs text-slate-500">{p.parentId}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p>{p.userId?.email}</p>
                      <p>{p.userId?.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{t(`relationships.${p.relationship}`) || p.relationship}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {(p.children || []).map((c) => `${c.fullName} (${c.studentId})`).join(', ') || t('common.none')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.userId?.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {p.userId?.isActive && (
                        <button onClick={() => handleDeactivate(p)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
                          <UserX className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('parents.editTitle', { id: editing.parentId }) : t('parents.createTitle')}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.fullName')}</label>
              <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.email')}</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.phone')}</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('parents.colRelationship')}</label>
              <select value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="Mother">{t('relationships.Mother')}</option>
                <option value="Father">{t('relationships.Father')}</option>
                <option value="Guardian">{t('relationships.Guardian')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.address')}</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                {editing ? t('teachers.newPasswordOpt') : t('teachers.initialPassword')}
              </label>
              <input type="password" required={!editing} minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('parents.linkChildren')}</label>
            <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1">
              {students.map((s) => (
                <label key={s._id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.children.includes(s._id)} onChange={() => toggleChild(s._id)} />
                  <span>{s.fullName} ({s.studentId})</span>
                </label>
              ))}
            </div>
          </div>

          {editing && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              <span>{t('teachers.accountActive')}</span>
            </label>
          )}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">{t('common.cancel')}</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">{t('parents.saveParent')}</button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
