import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Archive } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EthiopianDatePicker from '../../components/EthiopianDatePicker';
import api from '../../services/api';
import { formatDate, resolveFileUrl } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

const EMPTY_FORM = {
  fullName: '',
  gender: 'Female',
  dateOfBirth: '',
  admissionDate: '',
  classId: '',
  parentIds: [],
  medicalNotes: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  emergencyContactRelationship: '',
  status: 'active',
};

export default function AdminStudents() {
  const { lang, t } = useLanguage();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [parents, setParents] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [tick, setTick] = useState(0);

  const fetchAll = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/students', { params: { search, classId: classFilter, status: statusFilter } }),
      api.get('/classes'),
      api.get('/parents'),
    ])
      .then(([stuRes, clsRes, parRes]) => {
        if (ignore) return;
        setStudents(stuRes.data.students);
        setClasses(clsRes.data.classes);
        setParents(parRes.data.parents);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classFilter, statusFilter, tick]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setError('');
    setModalOpen(true);
  }

  function openEdit(s) {
    setEditing(s);
    setForm({
      fullName: s.fullName || '',
      gender: s.gender || 'Female',
      dateOfBirth: s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '',
      admissionDate: s.admissionDate ? s.admissionDate.slice(0, 10) : '',
      classId: s.classId?._id || '',
      parentIds: (s.parentIds || []).map((p) => p._id || p),
      medicalNotes: s.medicalNotes || '',
      emergencyContactName: s.emergencyContact?.name || '',
      emergencyContactPhone: s.emergencyContact?.phone || '',
      emergencyContactRelationship: s.emergencyContact?.relationship || '',
      status: s.status || 'active',
    });
    setPhotoFile(null);
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('fullName', form.fullName);
      fd.append('gender', form.gender);
      fd.append('dateOfBirth', form.dateOfBirth);
      if (form.admissionDate) fd.append('admissionDate', form.admissionDate);
      fd.append('classId', form.classId);
      fd.append('parentIds', JSON.stringify(form.parentIds));
      fd.append('medicalNotes', form.medicalNotes);
      fd.append('emergencyContactName', form.emergencyContactName);
      fd.append('emergencyContactPhone', form.emergencyContactPhone);
      fd.append('emergencyContactRelationship', form.emergencyContactRelationship);
      fd.append('status', form.status);
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await api.put(`/students/${editing._id}`, fd);
      } else {
        await api.post('/students', fd);
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('students.saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(s) {
    if (!window.confirm(t('students.confirmArchive', { name: s.fullName, id: s.studentId }))) return;
    await api.delete(`/students/${s._id}`);
    fetchAll();
  }

  function toggleParent(pid) {
    setForm((prev) => ({
      ...prev,
      parentIds: prev.parentIds.includes(pid)
        ? prev.parentIds.filter((id) => id !== pid)
        : [...prev.parentIds, pid],
    }));
  }

  return (
    <DashboardLayout title={t('students.pageTitle')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchAll()}
                placeholder={t('students.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            >
              <option value="">{t('students.allClasses')}</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.className}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            >
              <option value="">{t('students.allStatuses')}</option>
              <option value="active">{t('common.active')}</option>
              <option value="archived">{t('common.archived')}</option>
            </select>
            <button
              onClick={fetchAll}
              className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
            >
              {t('common.filter')}
            </button>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4" /> {t('students.registerStudent')}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">{t('students.colStudent')}</th>
                  <th className="px-4 py-3 text-left">{t('students.colGenderDob')}</th>
                  <th className="px-4 py-3 text-left">{t('students.colClass')}</th>
                  <th className="px-4 py-3 text-left">{t('students.colParents')}</th>
                  <th className="px-4 py-3 text-left">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!loading &&
                  students.map((s) => (
                    <tr key={s._id} className="hover:bg-amber-50/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {s.photo ? (
                            <img
                              src={resolveFileUrl(s.photo)}
                              alt={s.fullName}
                              className="w-9 h-9 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">
                              {s.fullName?.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900">{s.fullName}</p>
                            <p className="text-xs text-slate-500">{s.studentId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {s.gender === 'Male' ? t('common.male') : t('common.female')}
                        <span className="block text-xs text-slate-400">{formatDate(s.dateOfBirth, lang)}</span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {s.classId?.className || <span className="text-slate-400">{t('students.unassigned')}</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {(s.parentIds || []).map((p) => p.userId?.fullName).filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => openEdit(s)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title={t('common.edit')}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {s.status !== 'archived' && (
                          <button
                            onClick={() => handleArchive(s)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            title={t('common.archived')}
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!loading && students.length === 0 && (
              <p className="p-8 text-center text-slate-400 text-sm">{t('students.noStudents')}</p>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('students.editTitle', { id: editing.studentId }) : t('students.createTitle')}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.fullName')}</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('common.gender')}</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="Female">{t('common.female')}</option>
                <option value="Male">{t('common.male')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                {t('students.dobLabel')}
              </label>
              <EthiopianDatePicker
                required
                minYear={2005}
                value={form.dateOfBirth}
                onChange={(val) => setForm({ ...form, dateOfBirth: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('students.assignedClass')}</label>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="">{t('students.unassigned')}</option>
                {classes.filter((c) => c.isActive).map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.className} ({c.classLevel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('students.emergencyName')}</label>
              <input
                type="text"
                value={form.emergencyContactName}
                onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('students.emergencyPhone')}</label>
              <input
                type="text"
                value={form.emergencyContactPhone}
                onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('students.photoLabel')}</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              {t('students.linkParents')}
            </label>
            <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1.5">
              {parents.map((p) => (
                <label key={p._id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.parentIds.includes(p._id)}
                    onChange={() => toggleParent(p._id)}
                  />
                  <span>
                    {p.userId?.fullName} ({p.parentId})
                  </span>
                </label>
              ))}
              {parents.length === 0 && <p className="text-xs text-slate-400">{t('students.noParentsYet')}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('students.medicalNotes')}</label>
            <textarea
              rows={2}
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? t('common.saving') : t('students.saveStudent')}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
