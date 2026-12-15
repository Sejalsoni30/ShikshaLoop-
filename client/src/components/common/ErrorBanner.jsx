import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button.jsx';

export function ErrorBanner({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-red-900">{t('common.errorGeneric')}</p>
          {message && <p className="text-xs text-red-800 mt-1">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}
