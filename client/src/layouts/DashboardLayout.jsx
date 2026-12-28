import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCheck,
  BookOpen,
  CalendarCheck,
  Coins,
  FileText,
  CreditCard,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  UserCircle,
  ClipboardList,
  History,
  Images,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getCurrentEthiopianDate } from '../utils/format';
import LanguageSwitcher from '../components/LanguageSwitcher';
import SchoolLogo from '../components/SchoolLogo';

const MENU_BY_ROLE = {
  admin: [
    { to: '/admin', labelKey: 'nav.admin.dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', labelKey: 'nav.admin.students', icon: GraduationCap },
    { to: '/admin/teachers', labelKey: 'nav.admin.teachers', icon: UserCheck },
    { to: '/admin/parents', labelKey: 'nav.admin.parents', icon: Users },
    { to: '/admin/classes', labelKey: 'nav.admin.classes', icon: BookOpen },
    { to: '/admin/attendance', labelKey: 'nav.admin.attendance', icon: CalendarCheck },
    { to: '/admin/fees', labelKey: 'nav.admin.fees', icon: Coins },
    { to: '/admin/invoices', labelKey: 'nav.admin.invoices', icon: FileText },
    { to: '/admin/payments', labelKey: 'nav.admin.payments', icon: CreditCard },
    { to: '/admin/reports', labelKey: 'nav.admin.reports', icon: BarChart3 },
    { to: '/admin/notifications', labelKey: 'nav.admin.notifications', icon: Bell },
    { to: '/admin/gallery', labelKey: 'nav.admin.gallery', icon: Images },
    { to: '/admin/settings', labelKey: 'nav.admin.settings', icon: Settings },
  ],
  teacher: [
    { to: '/teacher', labelKey: 'nav.teacher.dashboard', icon: LayoutDashboard, end: true },
    { to: '/teacher/classes', labelKey: 'nav.teacher.classes', icon: BookOpen },
    { to: '/teacher/students', labelKey: 'nav.teacher.students', icon: GraduationCap },
    { to: '/teacher/take-attendance', labelKey: 'nav.teacher.takeAttendance', icon: ClipboardList },
    { to: '/teacher/attendance-history', labelKey: 'nav.teacher.attendanceHistory', icon: History },
    { to: '/teacher/profile', labelKey: 'nav.teacher.profile', icon: UserCircle },
  ],
  parent: [
    { to: '/parent', labelKey: 'nav.parent.dashboard', icon: LayoutDashboard, end: true },
    { to: '/parent/children', labelKey: 'nav.parent.children', icon: GraduationCap },
    { to: '/parent/attendance', labelKey: 'nav.parent.attendance', icon: CalendarCheck },
    { to: '/parent/payments', labelKey: 'nav.parent.payments', icon: CreditCard },
    { to: '/parent/payment-history', labelKey: 'nav.parent.paymentHistory', icon: History },
    { to: '/parent/notifications', labelKey: 'nav.parent.notifications', icon: Bell },
    { to: '/parent/profile', labelKey: 'nav.parent.profile', icon: UserCircle },
  ],
};

export default function DashboardLayout({ children, title }) {
  const { user, logout } = useAuth();
  const { lang, t, tRole } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = MENU_BY_ROLE[user?.role] || [];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <SchoolLogo size="md" />
          <div>
            <span className="font-display font-extrabold text-lg text-slate-900 block leading-none">
              {t('brand.name')}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              {t('common.portal', { role: tRole(user?.role) })}
            </span>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t(item.labelKey)}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <div className="px-3.5 py-2.5 mb-2 rounded-xl bg-slate-50 border border-slate-200/70">
          <p className="text-xs font-bold text-slate-900 truncate">{user?.fullName}</p>
          <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('common.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-amber-50/30">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 font-display truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
            <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              {getCurrentEthiopianDate(lang)?.formatted}
            </span>
            {user?.role !== 'teacher' && (
              <Link
                to={user?.role === 'admin' ? '/admin/notifications' : '/parent/notifications'}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-emerald-700 transition-colors"
                title={t('common.notifications')}
              >
                <Bell className="w-4 h-4" />
              </Link>
            )}
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {tRole(user?.role)}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
