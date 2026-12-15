import { Leaf } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { Button } from '../common/Button.jsx';
import { LanguageToggle } from './LanguageToggle.jsx';

export function PublicNavbar() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const homePath = user?.role === 'teacher' ? '/teacher' : '/dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900/10 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-forest-950">
              {t('brand.name')}
            </p>
            <p className="hidden sm:block truncate text-[11px] font-medium text-forest-700">
              {t('brand.tagline')}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageToggle />
          {isAuthenticated ? (
            <Link to={homePath}>
              <Button size="sm">{t('nav.dashboard')}</Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  {t('common.login')}
                </Button>
              </Link>
              <Link to="/register" className="hidden sm:inline-flex">
                <Button size="sm">{t('common.register')}</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
