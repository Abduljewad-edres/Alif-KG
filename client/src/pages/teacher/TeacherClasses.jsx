import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardList } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';

export default function TeacherClasses() {
  const { t } = useLanguage();
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    api.get('/teacher/classes').then((res) => setClasses(res.data.classes));
  }, []);

  return (
    <DashboardLayout title={t('teacherPortal.myClassesTitle')}>
      <div className="grid md:grid-cols-2 gap-5">
        {classes.map((c) => (
          <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase">{c.classId} • {c.classLevel}</span>
                <h2 className="text-xl font-extrabold text-slate-900 font-display">{c.className}</h2>
                <p className="text-xs text-slate-500">{t('classes.academicYear')}: {c.academicYear}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                <Users className="w-3.5 h-3.5" /> {t('teacherPortal.studentsBadge', { count: c.studentIds?.length || 0 })}
              </span>
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-end">
              <Link
                to={`/teacher/take-attendance?classId=${c._id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <ClipboardList className="w-4 h-4" /> {t('teacherPortal.takeAttendance')}
              </Link>
            </div>
          </div>
        ))}
        {classes.length === 0 && (
          <div className="col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
            {t('teacherPortal.noClassesAssigned')}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
