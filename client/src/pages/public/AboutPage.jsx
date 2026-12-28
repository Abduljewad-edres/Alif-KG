import PublicLayout from '../../layouts/PublicLayout';
import { BookOpen, HeartHandshake, Award } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';

export default function AboutPage() {
  const { t } = useLanguage();

  return (
    <PublicLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-display">
            {t('public.aboutTitle')}
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto">{t('public.aboutSubtitle')}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <BookOpen className="w-8 h-8 text-emerald-600" />
            <h2 className="font-bold text-lg font-display text-slate-900">{t('public.about1Title')}</h2>
            <p className="text-sm text-slate-600">{t('public.about1Desc')}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <HeartHandshake className="w-8 h-8 text-amber-600" />
            <h2 className="font-bold text-lg font-display text-slate-900">{t('public.about2Title')}</h2>
            <p className="text-sm text-slate-600">{t('public.about2Desc')}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <Award className="w-8 h-8 text-sky-600" />
            <h2 className="font-bold text-lg font-display text-slate-900">{t('public.about3Title')}</h2>
            <p className="text-sm text-slate-600">{t('public.about3Desc')}</p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
