import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { CheckCircle2, AlertTriangle, Truck } from 'lucide-react';
import { agpFormatKg, agpFormatMoney } from '../utils/agpFormatters.js';
import { AgpStatusBadge } from './AgpStatusBadge.jsx';

const AGP_LEG_LABELS = {
  direct: { text: 'Direct', style: 'bg-warning-container text-on-warning-container' },
  firstMile: { text: 'Farm-to-Hub', style: 'bg-primary-container text-on-primary-container' },
  lastMile: { text: 'Hub-to-Buyer', style: 'bg-info-container text-on-info-container' },
};

/**
 * Delivery logistics job card matching Stitch Delivery Partner dashboard.
 */
export function AgpJobCard({
  job,
  onAccept,
  onStatusChange,
  partnerCapacityKg,
  busyId = null,
}) {
  const { t } = useAgpTranslation();
  if (!job) return null;

  const leg = AGP_LEG_LABELS[job.legType] || AGP_LEG_LABELS.direct;
  const capacityInsufficient =
    job.status === 'available' &&
    partnerCapacityKg !== undefined &&
    Number(partnerCapacityKg) < Number(job.quantityKg);

  return (
    <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col justify-between gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full font-label text-label-sm ${leg.style}`}>
              {t(leg.text)}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-muted">{job.id}</span>
          </div>
          <span className="font-headline text-headline-md text-primary agp-tabular">
            {agpFormatMoney(job.feePaise)}
          </span>
        </div>

        <div>
          <h3 className="font-title text-title-lg text-on-surface">
            {job.pickup?.label || job.pickup?.district} →{' '}
            {job.destination?.label || job.destination?.district}
          </h3>
          <p className="font-body text-body-md text-on-surface-muted mt-0.5">
            {job.cropName ? `${job.cropName} • ` : ''}{t("Order")}{' '}
            <span className="font-mono text-mono-sm">{job.orderId}</span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-outline">
          <div>
            <span className="font-label text-label-sm text-on-surface-muted block">{t("Estimated distance")}</span>
            <span className="font-label text-label-lg agp-tabular">
              {job.distanceKm ? t("{arg0} km", { arg0: job.distanceKm }) : t("Est. corridor")}
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-muted block">{t("Cargo")}</span>
            <span className="font-label text-label-lg agp-tabular">
              {agpFormatKg(job.quantityKg)}
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-muted block">{t("Status")}</span>
            <AgpStatusBadge status={job.status} />
          </div>
        </div>

        <p className="font-body text-label-sm text-on-surface-muted">
          {job.distanceSource === 'openrouteservice'
            ? t("Road estimate between district headquarters • © openrouteservice.org by HeiGIT · © OpenStreetMap contributors")
            : t("Illustrative route estimate")}
        </p>

        {capacityInsufficient ? (
          <div className="p-2.5 rounded-md bg-warning-container text-on-warning-container text-label-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {t("Your registered capacity (")}{agpFormatKg(partnerCapacityKg)}{t(") is below")}{' '}
              {agpFormatKg(job.quantityKg)}{t(". Update vehicle capacity in Profile before accepting.")}
            </span>
          </div>
        ) : null}
      </div>

      {job.status === 'available' && onAccept ? (
        <button
          type="button"
          disabled={busyId === job.id || capacityInsufficient}
          onClick={() => onAccept(job)}
          className="min-h-[44px] w-full rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <span>{busyId === job.id ? t("Accepting...") : t("Accept Job")}</span>
        </button>
      ) : null}

      {job.status === 'accepted' && onStatusChange ? (
        <button
          type="button"
          disabled={busyId === job.id}
          onClick={() => onStatusChange(job, 'pickedUp')}
          className="min-h-[44px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Truck className="w-5 h-5" aria-hidden="true" />
          <span>{busyId === job.id ? t("Updating...") : t("Mark Picked Up")}</span>
        </button>
      ) : null}

      {job.status === 'pickedUp' && onStatusChange ? (
        <button
          type="button"
          disabled={busyId === job.id}
          onClick={() => onStatusChange(job, 'delivered')}
          className="min-h-[44px] w-full rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <span>{busyId === job.id ? t("Updating...") : t("Mark Delivered")}</span>
        </button>
      ) : null}
    </article>
  );
}
