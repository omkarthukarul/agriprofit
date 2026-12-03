import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { Star } from 'lucide-react';

/**
 * Displays verified transaction rating average, review count and completed deals.
 * Shows "Not yet rated" when ratingAverage is null or ratingCount is 0.
 */
export function AgpRatingSummary({
  ratingAverage = null,
  ratingCount = 0,
  completedCount = 0,
  compact = false,
}) {
  const { t } = useAgpTranslation();
  const hasRatings = typeof ratingAverage === 'number' && ratingCount > 0;

  return (
    <div className="flex flex-wrap items-center gap-2 text-label-md text-on-surface-muted agp-tabular">
      <span className="inline-flex items-center gap-1 text-on-surface font-label">
        <Star
          className={`w-4 h-4 ${hasRatings ? 'text-accent fill-accent' : 'text-outline-strong'}`}
          aria-hidden="true"
        />
        {hasRatings ? (
          <span>
            {ratingAverage.toFixed(1)}{' '}
            <span className="text-on-surface-muted font-body">({ratingCount})</span>
          </span>
        ) : (
          <span className="text-on-surface-muted font-body">{t("Not yet rated")}</span>
        )}
      </span>
      {!compact ? (
        <>
          <span aria-hidden="true">•</span>
          <span>
            {completedCount}{" " + t("verified") + " "}{completedCount === 1 ? t("deal") : t("deals")}
          </span>
        </>
      ) : null}
    </div>
  );
}
