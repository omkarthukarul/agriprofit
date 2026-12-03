import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpSourceBadge } from '../../components/AgpSourceBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import { agpGetGovernmentAnalytics } from '../../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpGovernmentAnalyticsPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetGovernmentAnalytics({ isDemoSession });
      setAnalytics(res.data);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, setDataSource]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const maxCropTrade = Math.max(
    ...(analytics?.byCrop || []).map((c) => Number(c.tradePaise) || 1),
    1,
  );
  const maxDistTrade = Math.max(
    ...(analytics?.byDistrict || []).map((d) => Number(d.tradePaise) || 1),
    1,
  );

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Government Trade Analytics")}
      pageSubtitle={t("Aggregated exclusively from completed B2B & B2G orders")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <AgpSourceBadge
          source={dataSource === 'demo-mock' ? 'demo-mock' : t("Aggregate Engine")}
          isSimulated={Boolean(analytics?.isSimulated) || dataSource === 'demo-mock'}
        />
      }
    >
      <AgpDataState status={status} error={error} onRetry={loadAnalytics}>
        {analytics ? (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card">
                <span className="font-label text-label-md text-on-surface-muted block">
                  {t("Completed Orders")}
                </span>
                <span className="font-headline text-headline-lg text-on-surface agp-tabular mt-1 block">
                  {analytics.completedOrders}
                </span>
              </article>

              <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card">
                <span className="font-label text-label-md text-on-surface-muted block">
                  {t("Completed Volume")}
                </span>
                <span className="font-headline text-headline-lg text-on-surface agp-tabular mt-1 block">
                  {agpFormatKg(analytics.totalVolumeKg)}
                </span>
              </article>

              <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card">
                <span className="font-label text-label-md text-on-surface-muted block">
                  {t("Total Trade Value")}
                </span>
                <span className="font-headline text-headline-lg text-primary agp-tabular mt-1 block">
                  {agpFormatMoney(analytics.totalTradePaise)}
                </span>
              </article>

              <article className="bg-primary text-on-primary rounded-lg p-5 shadow-card">
                <span className="font-label text-label-md text-primary-container block">
                  {t("Gov Procurement Spend")}
                </span>
                <span className="font-headline text-headline-lg text-accent agp-tabular mt-1 block">
                  {agpFormatMoney(analytics.procurementPaise)}
                </span>
              </article>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <article className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-secondary" aria-hidden="true" />
                  <h2 className="font-title text-title-lg text-on-surface">
                    {t("Completed Trade by Crop")}
                  </h2>
                </div>
                {(analytics.byCrop || []).length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-muted">
                    {t("No completed orders recorded yet.")}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {analytics.byCrop.map((item) => {
                      const pct = Math.max(10, Math.round((item.tradePaise / maxCropTrade) * 100));
                      return (
                        <div key={item.label} className="flex flex-col gap-1">
                          <div className="flex justify-between font-label text-label-md">
                            <span>{item.label}</span>
                            <span className="agp-tabular">
                              {agpFormatMoney(item.tradePaise)} ({agpFormatKg(item.volumeKg)})
                            </span>
                          </div>
                          <div className="w-full h-4 rounded-DEFAULT bg-surface border border-outline overflow-hidden">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>

              <article className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-secondary" aria-hidden="true" />
                  <h2 className="font-title text-title-lg text-on-surface">
                    {t("Completed Trade by District")}
                  </h2>
                </div>
                {(analytics.byDistrict || []).length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-muted">
                    {t("No completed district volume recorded yet.")}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {analytics.byDistrict.map((item) => {
                      const pct = Math.max(10, Math.round((item.tradePaise / maxDistTrade) * 100));
                      return (
                        <div key={item.label} className="flex flex-col gap-1">
                          <div className="flex justify-between font-label text-label-md">
                            <span>{item.label}</span>
                            <span className="agp-tabular">
                              {agpFormatMoney(item.tradePaise)} ({agpFormatKg(item.volumeKg)})
                            </span>
                          </div>
                          <div className="w-full h-4 rounded-DEFAULT bg-surface border border-outline overflow-hidden">
                            <div
                              className="h-full bg-accent"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            </section>
          </>
        ) : null}
      </AgpDataState>
    </AgpAppShell>
  );
}
