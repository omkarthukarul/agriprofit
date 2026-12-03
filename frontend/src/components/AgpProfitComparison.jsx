import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { Award, Ban } from 'lucide-react';
import { agpFormatMoney, agpMinutesToEta } from '../utils/agpFormatters.js';
import { AgpSourceBadge } from './AgpSourceBadge.jsx';

/**
 * Renders the Profit Optimization banner, visual horizontal bar chart and
 * itemized comparison cards matching Stitch `farmer_profit_optimizer`.
 */
export function AgpProfitComparison({
  options = [],
  recommendedOptionId = null,
  selectedOptionId = null,
  onSelectOption,
}) {
  const { t } = useAgpTranslation();
  if (!Array.isArray(options) || options.length === 0) {
    return null;
  }

  const recommended = options.find((opt) => opt.id === recommendedOptionId) || null;
  const bestDirect = options.find(
    (opt) => opt.feasible && opt.routeType === 'direct' && opt.id !== recommendedOptionId,
  );
  const savingsPaise =
    recommended && bestDirect ? recommended.netPaise - bestDirect.netPaise : 0;
  const savingsPct =
    recommended && bestDirect && bestDirect.netPaise > 0
      ? ((savingsPaise / bestDirect.netPaise) * 100).toFixed(2)
      : null;

  const maxGross = Math.max(...options.map((o) => Number(o.grossPaise) || 1), 1);

  return (
    <div className="flex flex-col gap-6">
      {/* Flagship Recommended Route Banner */}
      {recommended ? (
        <section className="bg-primary text-on-primary rounded-lg p-6 shadow-card grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-accent text-on-accent font-label text-label-md inline-flex items-center gap-1.5">
                <Award className="w-4 h-4" aria-hidden="true" />
                {t("Recommended •") + " "}{recommended.routeType === 'hub' ? t("Hub-Based Delivery") : t("Direct Delivery")}
              </span>
              {savingsPct && savingsPaise > 0 ? (
                <span className="px-2.5 py-1 rounded-full bg-secondary text-primary-container font-label text-label-sm">
                  {t("Est. +")}{savingsPct}{t("% Net Gain")}
                </span>
              ) : null}
            </div>
            <h2 className="font-headline text-headline-lg text-on-primary mt-1">
              {recommended.label}
            </h2>
            <p className="font-body text-body-md text-primary-container">{recommended.reason}</p>
          </div>

          <div className="lg:col-span-5 bg-secondary rounded-lg p-5 grid grid-cols-2 gap-4">
            <div>
              <span className="font-label text-label-sm text-primary-container block">
                {t("Est. Net Proceeds")}
              </span>
              <span className="font-display text-display-md-mobile sm:text-display-md text-accent agp-tabular">
                {agpFormatMoney(recommended.netPaise)}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-primary-container block">
                {savingsPaise > 0 ? t("Est. Gain vs Direct") : t("Est. Logistics Cost")}
              </span>
              <span className="font-headline text-headline-lg text-on-primary agp-tabular">
                {savingsPaise > 0
                  ? `+${agpFormatMoney(savingsPaise)}`
                  : agpFormatMoney(recommended.totalCostPaise)}
              </span>
              <span className="font-body text-label-sm text-primary-container block">
                {t("ETA") + " "}{agpMinutesToEta(recommended.estimatedMinutes)}
              </span>
            </div>
          </div>
        </section>
      ) : (
        <section
          role="alert"
          className="bg-error-container/60 border border-error/30 rounded-lg p-5 flex items-center gap-3"
        >
          <Ban className="w-5 h-5 text-error shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-title text-title-md text-on-error-container">
              {t("No feasible route found")}
            </h2>
            <p className="font-body text-body-md text-on-surface">
              {t("Adjust quantity or destination and re-run the optimizer.")}
            </p>
          </div>
        </section>
      )}

      {/* Horizontal Bar Comparison */}
      <section className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-5 shadow-card">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-title text-title-lg text-on-surface">
              {t("Net Proceeds & Cost Breakdown")}
            </h3>
            <p className="font-body text-body-md text-on-surface-muted">
              {t("Net proceeds = Gross revenue minus estimated transport and hub handling")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-label-md">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-accent inline-block" />{" " + t("Recommended Net")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-primary inline-block" />{" " + t("Net Proceeds")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-outline-strong/60 inline-block" />{" " + t("Logistics Cost")}
            </span>
          </div>
        </header>

        <div className="flex flex-col gap-4">
          {options.map((opt, idx) => {
            const isRec = opt.id === recommendedOptionId;
            const netPct = Math.max(8, Math.round((Math.max(0, opt.netPaise) / maxGross) * 100));
            const costPct = Math.max(0, Math.round((Math.max(0, opt.totalCostPaise) / maxGross) * 100));

            return (
              <div key={opt.id} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-label text-label-lg">
                  <span className="text-on-surface">
                    {idx + 1}. {opt.label}{' '}
                    {isRec ? (
                      <span className="ml-1.5 px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm">
                        {t("Best")}
                      </span>
                    ) : null}
                    {!opt.feasible ? (
                      <span className="ml-1.5 px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-label-sm">
                        {t("Infeasible")}
                      </span>
                    ) : null}
                  </span>
                  <span className="agp-tabular text-primary">
                    {t("Net:") + " "}{agpFormatMoney(opt.netPaise)}{' '}
                    <span className="text-on-surface-muted font-body">
                      / {agpFormatMoney(opt.grossPaise)}{" " + t("gross (-")}{agpFormatMoney(opt.totalCostPaise)})
                    </span>
                  </span>
                </div>

                <div
                  className="w-full h-8 rounded-md bg-surface flex overflow-hidden border border-outline"
                  aria-label={t("{arg0} net proceeds {arg1}", { arg0: opt.label, arg1: agpFormatMoney(opt.netPaise) })}
                >
                  <div
                    className={`h-full flex items-center px-3 font-label text-label-md agp-tabular truncate ${
                      isRec
                        ? 'bg-accent text-on-accent'
                        : opt.feasible
                          ? 'bg-primary text-on-primary'
                          : 'bg-outline-strong text-on-surface'
                    }`}
                    style={{ width: `${Math.min(100, netPct)}%` }}
                  >
                    {agpFormatMoney(opt.netPaise)}{" " + t("Net")}
                  </div>
                  {costPct > 0 ? (
                    <div
                      className="h-full bg-outline-strong/40"
                      style={{ width: `${Math.min(100 - Math.min(100, netPct), costPct)}%` }}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Comparison Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {options.map((opt) => {
          const isRec = opt.id === recommendedOptionId;
          const isSelected = opt.id === selectedOptionId;

          return (
            <article
              key={opt.id}
              className={`bg-surface-card rounded-lg p-6 shadow-card flex flex-col justify-between gap-4 ${
                isRec
                  ? 'border-2 border-primary'
                  : 'border border-outline'
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  {isRec ? (
                    <span className="px-2.5 py-1 rounded-full bg-accent text-on-accent font-label text-label-sm">
                      {t("Recommended")}
                    </span>
                  ) : (
                    <AgpSourceBadge isSimulated={opt.isSimulated !== false} source={t("Estimate")} />
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-surface text-on-surface-muted font-label text-label-sm border border-outline capitalize">
                    {opt.routeType}
                  </span>
                </div>

                <div>
                  <h4 className="font-title text-title-lg text-on-surface">{opt.label}</h4>
                  <p className="font-body text-body-md text-on-surface-muted mt-0.5">
                    {opt.distanceKm ? t("{arg0} km • ", { arg0: opt.distanceKm }) : ''}{t("ETA")}{' '}
                    {agpMinutesToEta(opt.estimatedMinutes)}
                  </p>
                </div>

                {opt.marketPriceSource ? (
                  <AgpSourceBadge
                    source={opt.marketPriceSource === 'listing' ? t("Listing price") : opt.marketPriceSource}
                    observedAt={opt.marketPriceObservedAt}
                    sourceUrl={opt.marketPriceSourceUrl}
                    isSimulated={opt.marketPriceIsSimulated}
                  />
                ) : null}
                {opt.distanceSource === 'openrouteservice' ? (
                  <p className="text-label-sm text-on-surface-muted">
                    {t("Road estimate between district headquarters • © openrouteservice.org by HeiGIT · © OpenStreetMap contributors")}
                  </p>
                ) : null}
                <dl className="flex flex-col gap-2 pt-3 border-t border-outline text-body-md">
                  <div className="flex justify-between">
                    <dt className="text-on-surface-muted">{t("Gross order revenue")}</dt>
                    <dd className="font-label agp-tabular">{agpFormatMoney(opt.grossPaise)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-muted">{t("Est. total deductions")}</dt>
                    <dd className="text-error agp-tabular">
                      -{agpFormatMoney(opt.totalCostPaise)}
                    </dd>
                  </div>
                </dl>

                {opt.reason ? (
                  <p className="font-body text-label-sm text-on-surface-muted">{opt.reason}</p>
                ) : null}
              </div>

              <div className="pt-3 border-t border-outline flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-label text-label-md text-on-surface-muted">
                    {t("Est. Net Proceeds")}
                  </span>
                  <span className="font-headline text-headline-md text-primary agp-tabular">
                    {agpFormatMoney(opt.netPaise)}
                  </span>
                </div>

                {onSelectOption ? (
                  <button
                    type="button"
                    disabled={!opt.feasible}
                    onClick={() => onSelectOption(opt)}
                    className={`min-h-[44px] w-full rounded-md font-label text-label-lg transition-colors duration-state-change disabled:opacity-50 ${
                      isSelected || isRec
                        ? 'bg-accent text-on-accent hover:bg-accent-container'
                        : 'bg-surface-card border border-outline text-on-surface hover:bg-surface-subtle'
                    }`}
                  >
                    {isSelected ? t("Selected Route") : isRec ? t("Use Recommended Route") : t("Choose Route")}
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
