import { useEffect, useState } from 'react';
import { GraduationCap, BookOpen, UserCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDate, resolveFileUrl } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ParentChildren() {
  const { lang, t } = useLanguage();
  const [children, setChildren] = useState([]);

  useEffect(() => {
    api.get('/parent/children').then((res) => setChildren(res.data.children || []));
  }, []);

  return (
    <DashboardLayout title={t('parentPortal.myChildrenTitle')}>
      <div className="grid md:grid-cols-2 gap-6">
        {children.map((c) => (
          <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {c.photo ? (
                  <img src={resolveFileUrl(c.photo)} alt={c.fullName} className="w-12 h-12 rounded-full object-cover border border-slate-200" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 font-display">{c.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    {c.studentId} • {c.gender === 'Male' ? t('common.male') : t('common.female')} • {t('parentPortal.dobLabel')}: {formatDate(c.dateOfBirth, lang)}
                  </p>
                </div>
              </div>
              <StatusBadge status={c.status} />
            </div>

            <div className="bg-amber-50/50 rounded-xl p-4 border border-amber-100 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>
                  {t('parentPortal.classLabel')}: {c.classId?.className || t('parentPortal.notAssignedYet')} ({c.classId?.classLevel || '—'})
                </span>
              </div>
              <div className="flex items-start gap-2 text-xs text-slate-600">
                <UserCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-700">{t('parentPortal.assignedTeachers')}</p>
                  {(c.classId?.teacherIds || []).map((tc) => (
                    <p key={tc._id}>
                      {tc.userId?.fullName} • {tc.userId?.phone || tc.userId?.email}
                    </p>
                  ))}
                  {(!c.classId?.teacherIds || c.classId.teacherIds.length === 0) && <p>{t('parentPortal.pendingAssignment')}</p>}
                </div>
              </div>
            </div>

            {c.medicalNotes && (
              <p className="text-xs text-slate-600">
                <strong className="text-slate-800">{t('parentPortal.medicalNotes')}</strong> {c.medicalNotes}
              </p>
            )}
          </div>
        ))}
        {children.length === 0 && (
          <div className="col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
            {t('parentPortal.noChildrenLinked')}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
