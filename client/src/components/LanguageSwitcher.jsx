import { Globe } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

export default function LanguageSwitcher({ compact = false }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold"
      role="group"
      aria-label="Language switcher"
    >
      {!compact && <Globe className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1 hidden sm:block" />}
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1 rounded-lg transition-colors ${
          lang === 'en' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('am')}
        className={`px-2.5 py-1 rounded-lg transition-colors ${
          lang === 'am' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        አማርኛ
      </button>
    </div>
  );
}
