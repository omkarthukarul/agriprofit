import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { MapPin, Route, ShieldCheck } from 'lucide-react';
import {
  agpFormatDateTime,
  agpFormatKg,
  agpFormatMoney,
  agpMinutesToEta,
} from '../utils/agpFormatters.js';
import { AgpStatusBadge } from './AgpStatusBadge.jsx';
import { AgpSourceBadge } from './AgpSourceBadge.jsx';

const AGP_ACTION_LABELS = {
  confirm: { label: 'Confirm & Dispatch', style: 'bg-accent text-on-accent hover:bg-accent-container' },
  reject: { label: 'Reject Order', style: 'border border-error/40 text-error hover:bg-error-container/40' },
  cancel: { label: 'Cancel Order', style: 'border border-outline text-on-surface hover:bg-surface-subtle' },
  complete: { label: 'Confirm Receipt & Complete', style: 'bg-primary text-on-primary hover:bg-secondary' },
};

/**
 * Displays an order card with route quote, logistics progress and role-allowed actions.
 */
export function AgpOrderCard({
  order,
  allowedActions = [],
  onAction,
  onViewProfile,
  onRateParticipant,
  busyAction = null,
}) {
  const { t } = useAgpTranslation();
  if (!order) return null;

  const jobs = Array.isArray(order.jobs) ? order.jobs : [];
  const routeQuote = order.routeQuote;

  return (
    <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-outline pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-mono-sm text-on-surface-muted uppercase">
              {order.id}
            </span>
            {order.batchCode ? (
              <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-surface border border-outline text-on-surface">
                {order.batchCode}
              </span>
            ) : null}
            <AgpStatusBadge status={order.status} />
            {order.settlementStatus === 'simulated' ? (
              <AgpStatusBadge status="simulated" label={t("Settlement Simulated")} />
            ) : null}
          </div>
          <h3 className="font-title text-title-lg text-on-surface mt-1.5">
            {agpFormatKg(order.quantityKg)} {order.cropName || t("Produce Lot")}
          </h3>
          <p className="font-body text-body-md text-on-surface-muted inline-flex items-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
            <span>
              {t("Destination:") + " "}{order.destination?.label || order.destination?.district},{' '}
              {order.destination?.state}
            </span>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="font-label text-label-sm text-on-surface-muted block">{t("Order Total")}</span>
          <span className="font-headline text-headline-md text-primary agp-tabular">
            {agpFormatMoney(order.totalPaise)}
          </span>
          <span className="font-body text-label-sm text-on-surface-muted block agp-tabular">
            @ {agpFormatMoney(order.pricePerKgPaise)}/kg
          </span>
        </div>
      </header>

      {/* Participants */}
      <div className="flex flex-wrap items-center gap-3 text-body-md">
        {order.farmer ? (
          <button
            type="button"
            onClick={() => onViewProfile?.(order.farmer)}
            className="px-3 py-1.5 rounded-md bg-surface border border-outline hover:bg-surface-subtle text-left"
          >
            <span className="text-label-sm text-on-surface-muted block">{t("Farmer")}</span>
            <span className="font-label text-label-md text-on-surface">
              {order.farmer.displayName} ({order.farmer.district})
            </span>
          </button>
        ) : null}

        {order.buyer ? (
          <button
            type="button"
            onClick={() => onViewProfile?.(order.buyer)}
            className="px-3 py-1.5 rounded-md bg-surface border border-outline hover:bg-surface-subtle text-left"
          >
            <span className="text-label-sm text-on-surface-muted block">
              {t("Buyer (")}{order.buyerRole === 'government' ? t("Government") : t("Wholesaler")})
            </span>
            <span className="font-label text-label-md text-on-surface">
              {order.buyer.displayName} ({order.buyer.district})
            </span>
          </button>
        ) : null}
      </div>

      {order.hubInspection?.status === 'rejected' ? (
        <div role="status" className="rounded-md border border-error/40 p-3 text-error">
          <p>{t("Shipment on hold after hub inspection.")}</p>
          <p>{t("Received quantity:") + " "}{agpFormatKg(order.hubInspection.receivedKg)}</p>
          {order.hubInspection.inspectionNote ? <p>{order.hubInspection.inspectionNote}</p> : null}
        </div>
      ) : null}

      {/* Route quote */}
      {routeQuote ? (
        <div className="p-3.5 rounded-md bg-surface border border-outline flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Route className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
            <div>
              <span className="font-label text-label-md text-on-surface block">
                {routeQuote.routeType === 'hub' ? t("Hub-Consolidated Route") : t("Direct Route")} •{' '}
                {routeQuote.distanceKm}{" " + t("km • ETA") + " "}{agpMinutesToEta(routeQuote.estimatedMinutes)}
              </span>
              {routeQuote.distanceSource === 'openrouteservice' ? (
                <p className="text-label-sm text-on-surface-muted">
                  {t("Road estimate between district headquarters • © openrouteservice.org by HeiGIT · © OpenStreetMap contributors")}
                </p>
              ) : null}
              <span className="font-body text-label-sm text-on-surface-muted agp-tabular">
                {t("Est. logistics:") + " "}{agpFormatMoney(routeQuote.totalCostPaise)}{" " + t("(Transport")}{' '}
                {agpFormatMoney(routeQuote.transportPaise)}{" " + t("+ Handling")}{' '}
                {agpFormatMoney(routeQuote.handlingPaise)})
              </span>
            </div>
          </div>
          {routeQuote.isSimulated ? <AgpSourceBadge isSimulated source={t("Estimate")} /> : null}
        </div>
      ) : null}

      {/* Delivery legs */}
      {jobs.length > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-on-surface-muted uppercase">
            {t("Delivery Legs")}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="p-3 rounded-md bg-surface-subtle/50 border border-outline flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-mono text-mono-sm text-on-surface-muted block">
                    {job.id} • {job.legType}
                  </span>
                  <span className="font-label text-label-md text-on-surface truncate block">
                    {job.pickup?.label || job.pickup?.district} →{' '}
                    {job.destination?.label || job.destination?.district}
                  </span>
                </div>
                <AgpStatusBadge status={job.status} />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Actions & Reviews */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-outline">
        <span className="font-body text-label-sm text-on-surface-muted">
          {t("Updated") + " "}{agpFormatDateTime(order.updatedAt || order.createdAt)}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {allowedActions.map((action) => {
            const cfg = AGP_ACTION_LABELS[action];
            if (!cfg) return null;
            return (
              <button
                key={action}
                type="button"
                disabled={busyAction === `${order.id}:${action}`}
                onClick={() => onAction?.(order, action)}
                className={`min-h-[44px] px-4 rounded-md font-label text-label-md transition-colors duration-state-change disabled:opacity-50 ${cfg.style}`}
              >
                {busyAction === `${order.id}:${action}` ? t("Updating...") : cfg.label}
              </button>
            );
          })}

          {order.status === 'completed' && onRateParticipant ? (
            <button
              type="button"
              onClick={() => onRateParticipant(order)}
              className="min-h-[44px] px-4 rounded-md border border-primary text-primary hover:bg-primary-container/40 font-label text-label-md inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t("Rate Participants")}</span>
            </button>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
