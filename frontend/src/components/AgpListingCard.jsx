import { AgpPublicText } from '../i18n/AgpPublicText.jsx';
import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { MapPin, User } from 'lucide-react';
import {
  agpFormatKg,
  agpFormatMoney,
  agpGetCropImageUrl,
} from '../utils/agpFormatters.js';
import { AgpRatingSummary } from './AgpRatingSummary.jsx';
import { AgpStatusBadge } from './AgpStatusBadge.jsx';

/**
 * Reusable produce lot card following docs/COMPONENT_CONTRACT.md (`AgpListingCard`).
 */
export function AgpListingCard({
  listing,
  farmerProfile,
  onView,
  onOrder,
  onSample,
  onOptimize,
  onViewFarmer,
}) {
  const { t } = useAgpTranslation();
  if (!listing) return null;

  const farmer = farmerProfile || listing.farmer;
  const imgSrc = agpGetCropImageUrl(listing.cropName, listing.category, listing.imageUrl);
  const isAvailable = listing.status === 'active' && listing.availableKg > 0;
  const gradeLabel =
    String(listing.qualityGrade || '').length === 1
      ? `Grade ${listing.qualityGrade}`
      : listing.qualityGrade;
  const hasFarmerRating =
    farmer &&
    (typeof farmer.ratingAverage === 'number' || typeof farmer.ratingCount === 'number');

  return (
    <article className="bg-surface-card border border-outline rounded-lg overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-state-change flex flex-col justify-between">
      <div>
        <div className="relative">
          <img
            src={imgSrc}
            alt={t("{arg0} from {arg1}", { arg0: listing.cropName, arg1: listing.district })}
            className="w-full h-44 object-cover bg-surface"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = agpGetCropImageUrl(listing.cropName, listing.category);
            }}
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-primary text-on-primary font-label text-label-sm capitalize">
            {listing.category}
          </span>
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-surface-card text-on-surface font-label text-label-sm border border-outline">
            {gradeLabel}
          </span>
        </div>

        <div className="p-5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-title text-title-lg text-on-surface truncate">
                <AgpPublicText text={listing.cropName} />
              </h3>
              <p className="font-body text-body-md text-on-surface-muted flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {farmer?.displayName ? `${farmer.displayName} • ` : ''}
                  {listing.district}, {listing.state}
                </span>
              </p>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-muted shrink-0">
              {listing.batchCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {farmer ? (
              <button
                type="button"
                onClick={() => onViewFarmer?.(farmer)}
                className="text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded inline-flex items-center gap-1.5 text-label-md text-secondary"
              >
                {hasFarmerRating ? (
                  <AgpRatingSummary
                    ratingAverage={farmer.ratingAverage}
                    ratingCount={farmer.ratingCount}
                    completedCount={farmer.completedCount}
                  />
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("View farmer profile")}</span>
                  </>
                )}
              </button>
            ) : (
              <AgpStatusBadge status={listing.status} />
            )}
            {listing.status !== 'active' ? <AgpStatusBadge status={listing.status} /> : null}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline">
            <div>
              <span className="font-label text-label-sm text-on-surface-muted block">
                {t("Bulk Price")}
              </span>
              <span className="font-headline text-headline-md text-primary agp-tabular">
                {agpFormatMoney(listing.pricePerKgPaise)} / kg
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-on-surface-muted block">
                {t("Available Stock")}
              </span>
              <span className="font-title text-title-md text-on-surface agp-tabular">
                {agpFormatKg(listing.availableKg)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <footer className="p-5 pt-0 flex flex-col gap-2">
        {onOrder ? (
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onOrder(listing)}
            className="w-full min-h-[44px] px-3 whitespace-nowrap rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-50"
          >
            {isAvailable ? t("Place Bulk Order") : t("Out of Stock")}
          </button>
        ) : null}

        {(onSample || onOptimize || onView) ? (
          <div className="flex flex-wrap items-center gap-2">
            {onSample ? (
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => onSample(listing)}
                className="flex-1 min-h-[44px] px-3 whitespace-nowrap rounded-md border border-outline text-on-surface font-label text-label-md hover:bg-surface-subtle disabled:opacity-50"
              >
                {t("Request Sample")}
              </button>
            ) : null}

            {onOptimize ? (
              <button
                type="button"
                onClick={() => onOptimize(listing)}
                className="flex-1 min-h-[44px] px-3 whitespace-nowrap rounded-md bg-accent text-on-accent font-label text-label-md hover:bg-accent-container"
              >
                {t("Optimize Profit")}
              </button>
            ) : null}

            {onView ? (
              <button
                type="button"
                onClick={() => onView(listing)}
                className="min-h-[44px] px-3.5 whitespace-nowrap rounded-md border border-outline text-on-surface font-label text-label-md hover:bg-surface-subtle"
              >
                {t("Details")}
              </button>
            ) : null}
          </div>
        ) : null}
      </footer>
    </article>
  );
}
