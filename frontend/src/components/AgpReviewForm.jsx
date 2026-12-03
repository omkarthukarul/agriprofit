import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { agpRoleLabel } from '../utils/agpFormatters.js';

const AGP_ROLE_REVIEW_HINTS = {
  farmer: 'Guide: Rate produce quality, accurate batch weight and farm dispatch readiness.',
  wholesaler: 'Guide: Rate payment readiness (simulated) and receiving coordination.',
  government: 'Guide: Rate institutional receiving readiness and dispatch coordination.',
  deliveryPartner: 'Guide: Rate pickup punctuality, transit care and safe cargo handling.',
};

/**
 * Verified transaction two-way review submission form (`AgpReviewForm`).
 */
export function AgpReviewForm({
  orderId,
  recipientId,
  contextKey,
  recipientName,
  recipientRole,
  onSubmit,
  isSubmitting = false,
  error = null,
}) {
  const { t } = useAgpTranslation();
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');

  function handleFormSubmit(event) {
    event.preventDefault();
    onSubmit?.({
      orderId,
      recipientId,
      contextKey,
      stars: Number(stars),
      comment: comment.trim() || undefined,
    });
  }

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
      <div className="p-3.5 rounded-md bg-surface border border-outline">
        <p className="font-label text-label-lg text-on-surface">
          {t("Rating") + " "}{recipientName || t("Transaction Participant")}{' '}
          {recipientRole ? `(${agpRoleLabel(recipientRole)})` : ''}
        </p>
        <p className="font-body text-label-sm text-on-surface-muted mt-0.5">
          {AGP_ROLE_REVIEW_HINTS[recipientRole] ||
            t("Share feedback on this completed B2B/B2G transaction.")}
        </p>
      </div>

      {error ? (
        <div role="alert" className="p-3 rounded-md bg-error-container text-on-error-container text-body-md">
          {error}
        </div>
      ) : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="font-label text-label-md text-on-surface">{t("Overall Rating (1–5) *")}</legend>
        <div className="flex items-center gap-2" role="radiogroup" aria-label={t("Star rating")}>
          {[1, 2, 3, 4, 5].map((value) => {
            const active = value <= stars;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={stars === value}
                aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                onClick={() => setStars(value)}
                className={`min-h-[44px] min-w-[44px] rounded-md border flex items-center justify-center transition-colors duration-state-change ${
                  active
                    ? 'border-primary bg-primary-container/60 text-primary'
                    : 'border-outline bg-surface-card text-on-surface-muted'
                }`}
              >
                <Star
                  className={`w-5 h-5 ${active ? 'fill-accent text-primary' : 'text-outline-strong'}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
          <span className="font-label text-label-lg text-on-surface ml-2 agp-tabular">
            {stars} / 5
          </span>
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="font-label text-label-md text-on-surface">{t("Review Comment (optional)")}</span>
          <span className="font-mono text-mono-sm text-on-surface-muted">
            {comment.length}/500
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t("Add verified observations about delivery, grade accuracy or receiving...")}
          className="rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        className="min-h-[44px] w-full rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50"
      >
        {isSubmitting ? t("Submitting Review...") : t("Submit Verified Review")}
      </button>
    </form>
  );
}
