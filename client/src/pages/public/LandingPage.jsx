import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Users,
  MapPin,
  Phone,
  Mail,
  Clock,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import { useLanguage } from '../../hooks/useLanguage';
import { usePublicContact } from '../../hooks/usePublicContact';

export default function LandingPage() {
  const { t } = useLanguage();
  const contact = usePublicContact();

  return (
    <PublicLayout>
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-amber-50/60 to-sky-50 py-16 sm:py-24 border-b border-amber-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
              <Sparkles className="w-3.5 h-3.5" /> {t('public.heroBadge')}
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 font-display leading-tight">
              {t('public.heroTitlePrefix')}{' '}
              <span className="text-emerald-600">{t('brand.name')}</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              {t('public.heroDesc')}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all"
              >
                {t('public.signInCta')} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-all"
              >
                {t('public.learnMoreCta')}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 font-display">{t('public.feat1Title')}</h3>
              <p className="text-xs text-slate-500">{t('public.feat1Desc')}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-2 mt-6">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 font-display">{t('public.feat2Title')}</h3>
              <p className="text-xs text-slate-500">{t('public.feat2Desc')}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
              <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 font-display">{t('public.feat3Title')}</h3>
              <p className="text-xs text-slate-500">{t('public.feat3Desc')}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-2 mt-6">
              <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 font-display">{t('public.feat4Title')}</h3>
              <p className="text-xs text-slate-500">{t('public.feat4Desc')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold text-slate-900 font-display">
            {t('public.portalsTitle')}
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">{t('public.portalsSubtitle')}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: t('public.adminCardTitle'),
              desc: t('public.adminCardDesc'),
              icon: ShieldCheck,
              color: 'bg-emerald-50 text-emerald-700',
            },
            {
              title: t('public.teacherCardTitle'),
              desc: t('public.teacherCardDesc'),
              icon: Users,
              color: 'bg-amber-50 text-amber-700',
            },
            {
              title: t('public.parentCardTitle'),
              desc: t('public.parentCardDesc'),
              icon: CreditCard,
              color: 'bg-sky-50 text-sky-700',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${card.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 font-display">{card.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact Information shown on public Home Page */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
              {t('public.homeContactTitle')}
            </h2>
            <p className="text-slate-600 mt-2 text-sm">{t('public.homeContactSubtitle')}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">{t('public.contactCampus')}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{contact.location}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">{t('public.contactPhone')}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{contact.phone}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-sky-100 text-sky-700 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">{t('public.contactEmail')}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5 break-all">{contact.email}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">{t('public.contactHours')}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{contact.hours}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
