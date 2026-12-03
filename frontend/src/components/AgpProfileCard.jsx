import { AgpPublicText } from '../i18n/AgpPublicText.jsx';
import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { MapPin, ArrowUpRight } from 'lucide-react';
import { agpGetInitials, agpRoleLabel } from '../utils/agpFormatters.js';
import { AgpRatingSummary } from './AgpRatingSummary.jsx';

/**
 * Public identity & reputation card strictly adhering to docs/PROFILE_CONTRACT.md.
 * Never renders private fields (email, phone, receivingAddress, hubId).
 */
export function AgpProfileCard({ profile, onView }) {
  const { t } = useAgpTranslation();
  if (!profile) {
    return null;
  }

  const roleDetails = profile.profile || {};

  return (
    <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="w-12 h-12 rounded-full object-cover border border-outline shrink-0"
              loading="lazy"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-primary text-on-primary font-headline text-title-md flex items-center justify-center shrink-0">
              {agpGetInitials(profile.displayName)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-title text-title-lg text-on-surface truncate">
                {profile.displayName}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                {agpRoleLabel(profile.role)}
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-muted inline-flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
              <span>
                {profile.district}, {profile.state}
              </span>
            </p>
          </div>
        </div>

        {onView ? (
          <button
            type="button"
            onClick={() => onView(profile)}
            className="min-h-[44px] px-3.5 rounded-md border border-outline bg-surface hover:bg-surface-subtle font-label text-label-md text-on-surface inline-flex items-center gap-1.5 shrink-0"
          >
            <span>{t("View Profile")}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {profile.bio ? (
        <p className="font-body text-body-md text-on-surface-muted"><AgpPublicText text={profile.bio} /></p>
      ) : null}

      <div className="flex flex-wrap gap-3 pt-3 border-t border-outline">
        {profile.role === 'farmer' && roleDetails.farmName ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Farm:") + " "}{roleDetails.farmName}
          </span>
        ) : null}
        {profile.role === 'farmer' && roleDetails.farmAreaHectares !== undefined ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface agp-tabular">
            {roleDetails.farmAreaHectares}{" " + t("ha")}
          </span>
        ) : null}
        {profile.role === 'farmer' && Array.isArray(roleDetails.crops) && roleDetails.crops.length > 0 ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Crops:") + " "}{roleDetails.crops.join(', ')}
          </span>
        ) : null}

        {profile.role === 'wholesaler' && roleDetails.organizationName ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Org:") + " "}{roleDetails.organizationName}
          </span>
        ) : null}
        {profile.role === 'wholesaler' && roleDetails.businessType ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Type:") + " "}{roleDetails.businessType}
          </span>
        ) : null}

        {profile.role === 'deliveryPartner' && roleDetails.vehicleType ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Vehicle:") + " "}{roleDetails.vehicleType}
          </span>
        ) : null}
        {profile.role === 'deliveryPartner' && roleDetails.capacityKg !== undefined ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface agp-tabular">
            {t("Capacity:") + " "}{roleDetails.capacityKg}{" " + t("kg")}
          </span>
        ) : null}
        {profile.role === 'deliveryPartner' && roleDetails.serviceArea ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Route:") + " "}{roleDetails.serviceArea}
          </span>
        ) : null}

        {profile.role === 'government' && roleDetails.organizationName ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {roleDetails.organizationName}
          </span>
        ) : null}
        {profile.role === 'government' && roleDetails.department ? (
          <span className="px-3 py-1 rounded-md bg-surface font-label text-label-md text-on-surface">
            {t("Dept:") + " "}{roleDetails.department}
          </span>
        ) : null}
      </div>

      {profile.role !== 'hubManager' ? (
        <div className="pt-2 border-t border-outline">
          <AgpRatingSummary
            ratingAverage={profile.ratingAverage}
            ratingCount={profile.ratingCount}
            completedCount={profile.completedCount}
          />
        </div>
      ) : null}
    </article>
  );
}
