import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-emerald-900/10 bg-white mt-12">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
        <div>
          <p className="font-bold text-forest-950">
            {t('brand.name')} — {t('brand.tagline')}
          </p>
          <p className="mt-0.5">{t('brand.wbBadge')}</p>
        </div>
        <div className="flex items-center gap-2 text-forest-900 bg-mint-50 border border-mint-200 rounded-xl px-3 py-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{t('landing.dpdpStrip')}</span>
        </div>
      </div>
    </footer>
  );
}
