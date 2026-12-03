import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, Star, Truck } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpJobCard } from '../../components/AgpJobCard.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpAcceptDeliveryJob,
  agpGetDeliveryJobs,
  agpUpdateJobStatus,
} from '../../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpDeliveryDashboardPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [availableJobs, setAvailableJobs] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [legFilter, setLegFilter] = useState('all');

  const loadJobs = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [availRes, mineRes] = await Promise.all([
        agpGetDeliveryJobs({ status: 'available' }, { isDemoSession, actorUser: user }),
        agpGetDeliveryJobs({ mine: true }, { isDemoSession, actorUser: user }),
      ]);
      setAvailableJobs(availRes.data || []);
      setMyJobs(mineRes.data || []);
      setDataSource(availRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function handleAccept(job) {
    setActionError('');
    setBusyId(job.id);
    try {
      await agpAcceptDeliveryJob(job.id, { isDemoSession, actorUser: user });
      await loadJobs();
    } catch (err) {
      setActionError(err?.message || 'Unable to accept job.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(job, nextStatus) {
    setActionError('');
    setBusyId(job.id);
    try {
      await agpUpdateJobStatus(job.id, nextStatus, { isDemoSession });
      await loadJobs();
    } catch (err) {
      setActionError(err?.message || 'Unable to update job status.');
    } finally {
      setBusyId(null);
    }
  }

  const activeTrip = myJobs.find((j) => ['accepted', 'pickedUp'].includes(j.status)) || null;
  const deliveredJobs = myJobs.filter((j) => j.status === 'delivered');
  const totalEarnings = deliveredJobs.reduce((acc, j) => acc + (Number(j.feePaise) || 0), 0);

  const filteredAvailable = availableJobs.filter((j) =>
    legFilter === 'all' ? true : j.legType === legFilter,
  );

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Delivery Job Marketplace")}
      pageSubtitle={
        user?.profile?.vehicleType
          ? `${user.profile.vehicleType} • ${agpFormatKg(user.profile.capacityKg || 0)}`
          : t("Complete vehicle profile before accepting loads")
      }
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <Link
          to="/app/delivery/my-jobs"
          className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-secondary inline-flex items-center gap-2"
        >
          <Truck className="w-4 h-4" aria-hidden="true" />
          <span>{t("My Active Trips (")}{myJobs.length})</span>
        </Link>
      }
    >
      {!user?.profile?.capacityKg ? (
        <div className="p-4 rounded-lg bg-warning-container text-on-warning-container flex flex-wrap items-center justify-between gap-3">
          <span className="font-label text-label-md">
            {t("Set your vehicle capacity (kg) in Profile to unlock job acceptance.")}
          </span>
          <Link
            to="/app/profile"
            className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center"
          >
            {t("Set Capacity")}
          </Link>
        </div>
      ) : null}

      {actionError ? (
        <div role="alert" className="p-3.5 rounded-md bg-error-container text-on-error-container font-label text-label-md">
          {actionError}
        </div>
      ) : null}

      <AgpDataState status={status} error={error} onRetry={loadJobs}>
        {/* Earnings + Rating + Active Trip Banner */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-muted">{t("Earned Payout")}</span>
                <IndianRupee className="w-4 h-4 text-secondary" aria-hidden="true" />
              </div>
              <span className="font-headline text-headline-lg text-on-surface agp-tabular">
                {agpFormatMoney(totalEarnings)}
              </span>
              <span className="font-body text-body-md text-success">
                {deliveredJobs.length}{" " + t("delivered trips")}
              </span>
            </article>

            <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-muted">{t("Partner Rating")}</span>
                <Star className="w-4 h-4 text-accent fill-accent" aria-hidden="true" />
              </div>
              <span className="font-headline text-headline-lg text-on-surface agp-tabular">
                {typeof user?.ratingAverage === 'number'
                  ? `${user.ratingAverage.toFixed(1)} ★`
                  : t("New")}
              </span>
              <span className="font-body text-body-md text-on-surface-muted">
                {user?.ratingCount || 0}{" " + t("verified ratings")}
              </span>
            </article>
          </div>

          <article className="lg:col-span-7 bg-primary text-on-primary rounded-lg p-5 flex flex-col justify-between gap-3 shadow-card">
            {activeTrip ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm">
                      {t("Active Trip •") + " "}{activeTrip.legType}
                    </span>
                    <span className="font-mono text-mono-sm text-primary-container">
                      {activeTrip.id}
                    </span>
                  </div>
                  <span className="font-title text-title-md text-accent agp-tabular">
                    {agpFormatMoney(activeTrip.feePaise)}{" " + t("Payout")}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-title text-title-lg text-on-primary">
                      {activeTrip.pickup?.label || activeTrip.pickup?.district} →{' '}
                      {activeTrip.destination?.label || activeTrip.destination?.district}
                    </p>
                    <p className="font-body text-body-md text-primary-container agp-tabular">
                      {agpFormatKg(activeTrip.quantityKg)} {activeTrip.cropName || ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === activeTrip.id}
                    onClick={() =>
                      handleStatusChange(
                        activeTrip,
                        activeTrip.status === 'accepted' ? 'pickedUp' : 'delivered',
                      )
                    }
                    className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50"
                  >
                    {busyId === activeTrip.id
                      ? t("Updating...")
                      : activeTrip.status === 'accepted'
                        ? t("Mark Picked Up")
                        : t("Mark Delivered")}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 my-auto">
                <div>
                  <span className="font-title text-title-lg text-on-primary block">
                    {t("Ready for Next Dispatch")}
                  </span>
                  <span className="font-body text-body-md text-primary-container">
                    {t("Accept an available direct, first-mile or last-mile load below.")}
                  </span>
                </div>
                <Link
                  to="/app/delivery/jobs"
                  className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center"
                >
                  {t("Browse All Jobs")}
                </Link>
              </div>
            )}
          </article>
        </section>

        {/* Leg Filters */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: `All Jobs (${availableJobs.length})` },
              { id: 'direct', label: 'Direct' },
              { id: 'firstMile', label: 'Farm-to-Hub' },
              { id: 'lastMile', label: 'Hub-to-Buyer' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setLegFilter(chip.id)}
                className={`shrink-0 min-h-[44px] px-4 rounded-full font-label text-label-md ${
                  legFilter === chip.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card border border-outline text-on-surface hover:bg-surface-subtle'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <span className="font-body text-body-md text-on-surface-muted">
            {t("Payouts & distances are simulated estimates (Demo)")}
          </span>
        </section>

        {filteredAvailable.length === 0 ? (
          <AgpDataState
            status="empty"
            emptyTitle={t("No available jobs in this lane")}
            emptyDescription={t("New direct, first-mile and last-mile transport jobs appear as soon as farmers confirm orders or hubs dispatch inventory.")}
          />
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredAvailable.map((job) => (
              <AgpJobCard
                key={job.id}
                job={job}
                partnerCapacityKg={user?.profile?.capacityKg}
                busyId={busyId}
                onAccept={handleAccept}
              />
            ))}
          </section>
        )}
      </AgpDataState>
    </AgpAppShell>
  );
}
