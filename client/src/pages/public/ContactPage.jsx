import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import { useLanguage } from '../../hooks/useLanguage';
import { usePublicContact } from '../../hooks/usePublicContact';

export default function ContactPage() {
  const { t } = useLanguage();
  const contact = usePublicContact();

  return (
    <PublicLayout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-display">
            {t('public.contactTitle')}
          </h1>
          <p className="text-slate-600">{t('public.contactSubtitle')}</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{t('public.contactCampus')}</h3>
              <p className="text-sm text-slate-600 mt-1">{contact.location}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{t('public.contactPhone')}</h3>
              <p className="text-sm text-slate-600 mt-1">{contact.phone}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-xl bg-sky-50 text-sky-600">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{t('public.contactEmail')}</h3>
              <p className="text-sm text-slate-600 mt-1">{contact.email}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{t('public.contactHours')}</h3>
              <p className="text-sm text-slate-600 mt-1">{contact.hours}</p>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
