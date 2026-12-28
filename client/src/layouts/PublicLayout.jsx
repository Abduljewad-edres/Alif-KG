import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { usePublicContact } from '../hooks/usePublicContact';
import LanguageSwitcher from '../components/LanguageSwitcher';
import SchoolLogo from '../components/SchoolLogo';

export default function PublicLayout({ children }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const contact = usePublicContact();
  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'teacher' ? '/teacher' : '/parent';

  const navLinkClass = ({ isActive }) =>
    isActive ? 'text-emerald-600' : 'text-slate-600 hover:text-slate-900';

  return (
    <div className="min-h-screen flex flex-col bg-amber-50/30">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3">
            <SchoolLogo size="md" />
            <div>
              <span className="font-display font-extrabold text-lg text-slate-900 block leading-none">
                {t('brand.name')}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {t('brand.subtitle')}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <NavLink to="/" end className={navLinkClass}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t('nav.about')}
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              {t('nav.contact')}
            </NavLink>
            <NavLink to="/images" className={navLinkClass}>
              {t('nav.images')}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            {user ? (
              <Link
                to={dashboardPath}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-xs whitespace-nowrap"
              >
                {t('nav.goToDashboard')}
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-xs whitespace-nowrap"
              >
                {t('nav.portalLogin')}
              </Link>
            )}
          </div>
        </div>

        {/* Mobile navigation strip */}
        <nav className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-center gap-5 text-xs font-semibold bg-white">
          <NavLink to="/" end className={navLinkClass}>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            {t('nav.about')}
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            {t('nav.contact')}
          </NavLink>
          <NavLink to="/images" className={navLinkClass}>
            {t('nav.images')}
          </NavLink>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-900 text-slate-300 py-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SchoolLogo size="sm" />
            <div>
              <p className="font-display font-bold text-white">{t('brand.fullName')}</p>
              <p className="text-xs text-slate-400">
                {contact.location} • {contact.phone} • {contact.email}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            {t('brand.copyright', { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>
    </div>
  );
}
