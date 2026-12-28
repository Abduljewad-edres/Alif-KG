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
  username: '',
  phone: '',
  password: '',
  gender: 'Female',
  qualification: '',
  address: '',
  assignedClasses: [],
  isActive: true,
};

export default function AdminTeachers() {
  const { t } = useLanguage();
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  const fetchAll = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/teachers', { params: { search } }),
      api.get('/classes'),
    ]).then(([tRes, cRes]) => {
      if (ignore) return;
      setTeachers(tRes.data.teachers);
      setClasses(cRes.data.classes);
    });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError('');
    setModalOpen(true);
  }

  function openEdit(teacher) {
    setEditing(teacher);
    setForm({
      fullName: teacher.userId?.fullName || '',
      email: teacher.userId?.email || '',
      username: teacher.userId?.username || '',
      phone: teacher.userId?.phone || '',
      password: '',
      gender: teacher.gender || 'Female',
      qualification: teacher.qualification || '',
      address: teacher.address || '',
      assignedClasses: (teacher.assignedClasses || []).map((c) => c._id || c),
      isActive: teacher.userId?.isActive ?? true,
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
        await api.put(`/teachers/${editing._id}`, payload);
      } else {
        await api.post('/teachers', payload);
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('teachers.saveFailed'));
    }
  }

  async function handleDeactivate(teacher) {
    if (!window.confirm(t('teachers.confirmDeactivate', { name: teacher.userId?.fullName }))) return;
    await api.delete(`/teachers/${teacher._id}`);
    fetchAll();
  }

  function toggleClass(cid) {
    setForm((prev) => ({
      ...prev,
      assignedClasses: prev.assignedClasses.includes(cid)
        ? prev.assignedClasses.filter((id) => id !== cid)
        : [...prev.assignedClasses, cid],
    }));
  }

  return (
    <DashboardLayout title={t('teachers.pageTitle')}>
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
                placeholder={t('teachers.searchPlaceholder')}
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
            <Plus className="w-4 h-4" /> {t('teachers.registerTeacher')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('teachers.colTeacher')}</th>
                  <th className="px-4 py-3 text-left">{t('teachers.colContact')}</th>
                  <th className="px-4 py-3 text-left">{t('teachers.colQualification')}</th>
                  <th className="px-4 py-3 text-left">{t('teachers.colClasses')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((teacher) => (
                  <tr key={teacher._id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{teacher.userId?.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {teacher.teacherId} • {teacher.gender === 'Male' ? t('common.male') : t('common.female')}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p>{teacher.userId?.email}</p>
                      <p>{teacher.userId?.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{teacher.qualification || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {(teacher.assignedClasses || []).map((c) => c.className).join(', ') || t('common.none')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={teacher.userId?.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => openEdit(teacher)} className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {teacher.userId?.isActive && (
                        <button onClick={() => handleDeactivate(teacher)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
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
        title={editing ? t('teachers.editTitle', { id: editing.teacherId }) : t('teachers.createTitle')}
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
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.gender')}</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="Female">{t('common.female')}</option>
                <option value="Male">{t('common.male')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('teachers.colQualification')}</label>
              <input type="text" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                {editing ? t('teachers.newPasswordOpt') : t('teachers.initialPassword')}
              </label>
              <input type="password" required={!editing} minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.address')}</label>
            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('teachers.assignClasses')}</label>
            <div className="max-h-28 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1">
              {classes.map((c) => (
                <label key={c._id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.assignedClasses.includes(c._id)} onChange={() => toggleClass(c._id)} />
                  <span>{c.className} ({c.classLevel})</span>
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
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">{t('teachers.saveTeacher')}</button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
