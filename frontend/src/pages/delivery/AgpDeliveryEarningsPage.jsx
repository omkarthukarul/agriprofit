import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { IndianRupee } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpSourceBadge } from '../../components/AgpSourceBadge.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import { agpGetDeliveryJobs } from '../../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpDeliveryEarningsPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [jobs, setJobs] = useState([]);

  const loadEarnings = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetDeliveryJobs(
        { mine: true },
        { isDemoSession, actorUser: user },
      );
      setJobs(res.data || []);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  const delivered = jobs.filter((j) => j.status === 'delivered');
  const inProgress = jobs.filter((j) => ['accepted', 'pickedUp'].includes(j.status));
  const totalEarned = delivered.reduce((sum, j) => sum + (Number(j.feePaise) || 0), 0);
  const pendingAmount = inProgress.reduce((sum, j) => sum + (Number(j.feePaise) || 0), 0);

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Fleet Earnings")}
      pageSubtitle={t("Completed trip payouts and in-transit commitments")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={<AgpSourceBadge source={t("Simulated Settlement")} isSimulated />}
    >
      <AgpDataState status={status} error={error} onRetry={loadEarnings}>
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <article className="bg-primary text-on-primary rounded-lg p-6 shadow-card flex flex-col gap-1">
            <span className="font-label text-label-md text-primary-container inline-flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-accent" aria-hidden="true" />
              {t("Settled Delivery Payouts (Simulated)")}
            </span>
            <span className="font-display text-display-md text-accent agp-tabular">
              {agpFormatMoney(totalEarned)}
            </span>
            <span className="font-body text-body-md text-primary-container">
              {t("Across") + " "}{delivered.length}{" " + t("delivered trips")}
            </span>
          </article>

          <article className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              {t("In-Progress Job Fees")}
            </span>
            <span className="font-display text-display-md text-on-surface agp-tabular">
              {agpFormatMoney(pendingAmount)}
            </span>
            <span className="font-body text-body-md text-on-surface-muted">
              {t("Across") + " "}{inProgress.length}{" " + t("active assignments")}
            </span>
          </article>
        </section>

        <section className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
          <h2 className="font-title text-title-lg text-on-surface">{t("Trip Ledger")}</h2>

          {jobs.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-muted">
              {t("No assigned delivery trips recorded yet.")}
            </p>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline text-label-md text-on-surface-muted">
                      <th className="py-2.5 pr-4">{t("Job ID")}</th>
                      <th className="py-2.5 pr-4">{t("Route")}</th>
                      <th className="py-2.5 pr-4">{t("Leg")}</th>
                      <th className="py-2.5 pr-4">{t("Load")}</th>
                      <th className="py-2.5 pr-4">{t("Status")}</th>
                      <th className="py-2.5">{t("Fee")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline text-body-md">
                    {jobs.map((job) => (
                      <tr key={job.id}>
                        <td className="py-3 pr-4 font-mono text-mono-sm">{job.id}</td>
                        <td className="py-3 pr-4">
                          {job.pickup?.district} → {job.destination?.district}
                        </td>
                        <td className="py-3 pr-4">{job.legType}</td>
                        <td className="py-3 pr-4 agp-tabular">{agpFormatKg(job.quantityKg)}</td>
                        <td className="py-3 pr-4">
                          <AgpStatusBadge status={job.status} />
                        </td>
                        <td className="py-3 font-label text-primary agp-tabular">
                          {agpFormatMoney(job.feePaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden flex flex-col gap-3">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-md bg-surface border border-outline flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-mono-sm text-on-surface-muted">{job.id}</span>
                      <AgpStatusBadge status={job.status} />
                    </div>
                    <p className="font-title text-title-md text-on-surface">
                      {job.pickup?.district} → {job.destination?.district}
                    </p>
                    <div className="flex items-center justify-between text-body-md">
                      <span className="text-on-surface-muted agp-tabular">
                        {job.legType} • {agpFormatKg(job.quantityKg)}
                      </span>
                      <span className="font-headline text-title-md text-primary agp-tabular">
                        {agpFormatMoney(job.feePaise)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </AgpDataState>
    </AgpAppShell>
  );
}
