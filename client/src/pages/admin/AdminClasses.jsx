import { useEffect, useState } from 'react';
import { Plus, Pencil, Users } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../services/api';
import { getCurrentEthiopianDate } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

const EMPTY = {
  className: '',
  classLevel: 'KG-1',
  academicYear: `${getCurrentEthiopianDate()?.year || 2019} E.C.`,
  capacity: 25,
  isActive: true,
};

export default function AdminClasses() {
  const { t } = useLanguage();
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const [assignModal, setAssignModal] = useState(null);
  const [selTeachers, setSelTeachers] = useState([]);
  const [selStudents, setSelStudents] = useState([]);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  const fetchAll = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/classes'),
      api.get('/teachers'),
      api.get('/students', { params: { status: 'active' } }),
    ]).then(([cRes, tRes, sRes]) => {
      if (ignore) return;
      setClasses(cRes.data.classes);
      setTeachers(tRes.data.teachers);
      setStudents(sRes.data.students);
    });
    return () => {
      ignore = true;
    };
  }, [tick]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError('');
    setModalOpen(true);
  }

  function openEdit(c) {
    setEditing(c);
    setForm({
      className: c.className,
      classLevel: c.classLevel,
      academicYear: c.academicYear,
      capacity: c.capacity,
      isActive: c.isActive,
    });
    setError('');
    setModalOpen(true);
  }

  function openAssign(c) {
    setAssignModal(c);
    setSelTeachers((c.teacherIds || []).map((tc) => tc._id || tc));
    setSelStudents((c.studentIds || []).map((s) => s._id || s));
    setError('');
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.put(`/classes/${editing._id}`, form);
      } else {
        await api.post('/classes', form);
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('classes.saveFailed'));
    }
  }

  async function handleAssignSave(e) {
    e.preventDefault();
    setError('');
    try {
      await api.put(`/classes/${assignModal._id}/assign`, {
        teacherIds: selTeachers,
        studentIds: selStudents,
      });
      setAssignModal(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || t('classes.assignFailed'));
    }
  }

  return (
    <DashboardLayout title={t('classes.pageTitle')}>
      <div className="space-y-5">
        <div className="flex justify-end">
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4" /> {t('classes.createClass')}
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((c) => {
            const enrolled = c.studentIds?.length || 0;
            const pct = Math.min(100, Math.round((enrolled / (c.capacity || 1)) * 100));
            return (
              <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-emerald-600 uppercase">{c.classId} • {c.classLevel}</span>
                    <h3 className="text-lg font-extrabold text-slate-900 font-display">{c.className}</h3>
                    <p className="text-xs text-slate-500">{t('classes.academicYear')}: {c.academicYear}</p>
                  </div>
                  <StatusBadge status={c.isActive ? 'Active' : 'Inactive'} />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                    <span>{t('classes.capacity')}</span>
                    <span>{t('classes.studentsCount', { enrolled, capacity: c.capacity })}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="text-xs text-slate-600">
                  <p className="font-bold text-slate-700 mb-0.5">{t('classes.teachersLabel')}</p>
                  <p>{(c.teacherIds || []).map((tc) => tc.userId?.fullName).filter(Boolean).join(', ') || t('classes.noTeacher')}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => openAssign(c)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    <Users className="w-3.5 h-3.5" /> {t('classes.assignBtn')}
                  </button>
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? t('classes.editClass') : t('classes.createClass')}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('classes.className')}</label>
            <input type="text" required value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder={t('classes.classNamePlaceholder')} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('classes.classLevel')}</label>
              <select value={form.classLevel} onChange={(e) => setForm({ ...form, classLevel: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="Nursery">Nursery</option>
                <option value="KG-1">KG-1</option>
                <option value="KG-2">KG-2</option>
                <option value="KG-3">KG-3</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('classes.academicYear')}</label>
              <input type="text" required value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('classes.maxCapacity')}</label>
            <input type="number" min={1} required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              <span>{t('classes.activeClass')}</span>
            </label>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">{t('common.cancel')}</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">{t('classes.saveClass')}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(assignModal)} onClose={() => setAssignModal(null)} title={t('classes.assignTitle', { name: assignModal?.className })} maxWidth="max-w-xl">
        <form onSubmit={handleAssignSave} className="space-y-4">
          {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">{t('classes.assignTeachers')}</label>
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-3 space-y-1.5">
              {teachers.map((tc) => (
                <label key={tc._id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selTeachers.includes(tc._id)}
                    onChange={() =>
                      setSelTeachers((p) => (p.includes(tc._id) ? p.filter((x) => x !== tc._id) : [...p, tc._id]))
                    }
                  />
                  <span>{tc.userId?.fullName} ({tc.teacherId})</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              {t('classes.assignStudents', { capacity: assignModal?.capacity })}
            </label>
            <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-3 space-y-1.5">
              {students.map((s) => (
                <label key={s._id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selStudents.includes(s._id)}
                    onChange={() =>
                      setSelStudents((p) => (p.includes(s._id) ? p.filter((x) => x !== s._id) : [...p, s._id]))
                    }
                  />
                  <span>{s.fullName} ({s.studentId})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAssignModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">{t('common.cancel')}</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">{t('classes.saveAssignments')}</button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
