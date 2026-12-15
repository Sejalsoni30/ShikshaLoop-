import { Cpu, FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function DemoModeBadge({ isDemoMode = true, compact = false }) {
  const { t } = useTranslation();

  if (!isDemoMode) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-forest-900">
        <Cpu className="h-3.5 w-3.5" />
        {t('common.liveAiLabel')}
      </span>
    );
  }

  return (
    <span
      title={t('common.demoModeTooltip')}
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950"
    >
      <FlaskConical className="h-3.5 w-3.5 text-amber-800 shrink-0" />
      <span>{compact ? 'Demo Mode' : t('common.demoModeLabel')}</span>
    </span>
  );
}
