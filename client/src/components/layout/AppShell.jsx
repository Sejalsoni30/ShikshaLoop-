import {
  BarChart3,
  BookOpenCheck,
  BrainCircuit,
  Compass,
  LayoutDashboard,
  Leaf,
  LogOut,
  MessageSquareHeart,
  ShieldCheck
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { DemoModeBadge } from '../common/DemoModeBadge.jsx';
import { LanguageToggle } from './LanguageToggle.jsx';

export function AppShell({ children }) {
  const { t } = useTranslation();
  const { user, studentProfile, aiStatus, logout } = useAuth();
  const navigate = useNavigate();

  const isTeacher = user?.role === 'teacher';

  const navItems = isTeacher
    ? [
        { to: '/teacher', label: t('nav.teacher'), icon: BarChart3 },
        { to: '/profile', label: t('nav.profile'), icon: ShieldCheck }
      ]
    : [
        { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
        { to: '/quiz', label: t('nav.quiz'), icon: BookOpenCheck },
        { to: '/mistakes', label: t('nav.mistakes'), icon: BrainCircuit },
        { to: '/tutor', label: t('nav.tutor'), icon: MessageSquareHeart },
        { to: '/roadmap', label: t('nav.roadmap'), icon: Compass },
        { to: '/profile', label: t('nav.profile'), icon: ShieldCheck }
      ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-emerald-900/10 bg-white">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-emerald-900/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-900 text-white">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-extrabold text-forest-950">{t('brand.name')}</p>
            <p className="truncate text-[11px] font-medium text-forest-700">
              {isTeacher
                ? t('common.teacher')
                : studentProfile
                ? `${t('common.classLabel', { level: studentProfile.classLevel })} · ${studentProfile.board}`
                : t('common.student')}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition min-h-[44px] ${
                    isActive
                      ? 'bg-mint-100 text-forest-950 border border-mint-200'
                      : 'text-slate-700 hover:bg-mint-50 hover:text-forest-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-emerald-900/10 p-4 space-y-3">
          <DemoModeBadge isDemoMode={aiStatus?.isDemoMode} />
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900">{user?.fullName}</p>
              <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title={t('common.logout')}
              aria-label={t('common.logout')}
              className="rounded-lg p-2 text-slate-600 hover:bg-red-50 hover:text-red-700 min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-6">
        <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-forest-900 text-white">
                <Leaf className="h-4 w-4" />
              </div>
              <span className="truncate font-extrabold text-sm text-forest-950">
                {t('brand.name')}
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2">
              <span className="text-xs font-semibold text-forest-800 bg-mint-50 border border-mint-200 rounded-full px-3 py-1">
                {t('brand.wbBadge')}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden sm:block lg:hidden">
                <DemoModeBadge isDemoMode={aiStatus?.isDemoMode} compact />
              </div>
              <LanguageToggle />
              <button
                type="button"
                onClick={handleLogout}
                className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-red-50 hover:text-red-700 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label={t('common.logout')}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
          {aiStatus?.isDemoMode && (
            <div className="sm:hidden border-t border-amber-200 bg-amber-50/90 px-3 py-1 flex justify-center">
              <DemoModeBadge isDemoMode compact />
            </div>
          )}
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-3 py-5 sm:px-6 sm:py-7 min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation (360px friendly) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-emerald-900/15 bg-white/95 backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-0.5 px-1 py-1">
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 min-h-[48px] text-[10px] font-semibold transition ${
                    isActive ? 'text-forest-900 bg-mint-50' : 'text-slate-600'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate w-full text-center">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
