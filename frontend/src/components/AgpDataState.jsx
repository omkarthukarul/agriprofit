import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

/**
 * Uniform async data wrapper rendering loading skeletons, error alerts with retry,
 * empty states, or children when status is "success".
 */
export function AgpDataState({
  status = 'success',
  error,
  onRetry,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Records matching your view will appear here.',
  emptyAction = null,
  children,
}) {
  const { t } = useAgpTranslation();
  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-4"
      >
        <div className="h-5 w-48 rounded bg-surface animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-24 rounded-md bg-surface animate-pulse" />
          <div className="h-24 rounded-md bg-surface animate-pulse" />
        </div>
        <span className="sr-only">{t("Loading AgriProfit data")}</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="bg-error-container/50 border border-error/30 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-title text-title-md text-on-error-container">
              {t("Unable to load data")}
            </h3>
            <p className="font-body text-body-md text-on-surface mt-1">
              {error?.message || error || t("Something went wrong while contacting the server.")}
            </p>
          </div>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 rounded-md bg-surface-card border border-outline font-label text-label-lg text-on-surface hover:bg-surface-subtle inline-flex items-center justify-center gap-2 shrink-0"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>{t("Retry")}</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (status === 'empty') {
    return (
      <div className="bg-surface-card border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-surface flex items-center justify-center text-secondary">
          <Inbox className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="max-w-md">
          <h3 className="font-title text-title-md text-on-surface">{emptyTitle}</h3>
          <p className="font-body text-body-md text-on-surface-muted mt-1">{emptyDescription}</p>
        </div>
        {emptyAction}
      </div>
    );
  }

  return children;
}
