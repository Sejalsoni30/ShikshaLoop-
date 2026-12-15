import { Languages } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage.js';

export function LanguageToggle({ className = '' }) {
  const { lang, setLanguage } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-xl border border-emerald-900/15 bg-white p-0.5 shadow-xs ${className}`}
      role="group"
      aria-label="Language switch"
    >
      <span className="hidden sm:inline-flex pl-2 pr-1 text-forest-900">
        <Languages className="h-3.5 w-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition min-h-[34px] ${
          lang === 'en'
            ? 'bg-forest-900 text-white'
            : 'text-slate-700 hover:bg-mint-50'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('bn')}
        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition min-h-[34px] ${
          lang === 'bn'
            ? 'bg-forest-900 text-white'
            : 'text-slate-700 hover:bg-mint-50'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
}
