import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpJobCard } from '../../components/AgpJobCard.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpAcceptDeliveryJob,
  agpGetDeliveryJobs,
} from '../../services/agpPlatformService.js';

export function AgpDeliveryJobsPage() {
  const { t } = useAgpTranslation();
  const navigate = useNavigate();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [legFilter, setLegFilter] = useState('all');

  const loadJobs = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetDeliveryJobs(
        { status: 'available' },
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
    loadJobs();
  }, [loadJobs]);

  async function handleAccept(job) {
    if (busyId) return;
    setActionError('');
    setBusyId(job.id);
    try {
      await agpAcceptDeliveryJob(job.id, { isDemoSession, actorUser: user });
      navigate('/app/delivery/my-jobs');
    } catch (err) {
      setActionError(err?.message || t('Unable to accept job.'));
      if (err?.status === 409) await loadJobs();
    } finally {
      setBusyId(null);
    }
  }

  const needsCapacity = !(user?.profile?.capacityKg > 0);
  const filtered = jobs.filter((j) => (legFilter === 'all' ? true : j.legType === legFilter));

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Available Delivery Jobs")}
      pageSubtitle={t("Atomic first-come-first-served dispatch board")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={<button type="button" disabled={status === 'loading' || Boolean(busyId)} onClick={loadJobs}
        className="min-h-[44px] rounded-md border border-outline px-3 font-semibold disabled:opacity-50">{t('Refresh jobs')}</button>}
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: t('All ({count})', { count: jobs.length }) },
          { id: 'direct', label: 'Direct' },
          { id: 'firstMile', label: 'Farm-to-Hub' },
          { id: 'lastMile', label: 'Hub-to-Buyer' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setLegFilter(tab.id)}
            className={`shrink-0 min-h-[44px] px-4 rounded-full font-label text-label-md ${
              legFilter === tab.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-card border border-outline text-on-surface hover:bg-surface-subtle'
            }`}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      {actionError ? (
        <div role="alert" className="p-3.5 rounded-md bg-error-container text-on-error-container font-label text-label-md">
          {actionError}
        </div>
      ) : null}

      <AgpDataState
        status={status === 'success' && filtered.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadJobs}
        emptyTitle={needsCapacity ? t('Add your vehicle capacity') : t("No open delivery jobs")}
        emptyDescription={needsCapacity ? t('Set your vehicle capacity in Profile to see eligible jobs.') : t('Check back soon as farmers confirm bulk orders or hubs dispatch last-mile consignments.')}
        emptyAction={needsCapacity ? <Link to="/app/profile" className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-4 font-semibold text-on-accent">{t('Open profile')}</Link> : null}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((job) => (
            <AgpJobCard
              key={job.id}
              job={job}
              partnerCapacityKg={user?.profile?.capacityKg}
              busyId={busyId}
              onAccept={handleAccept}
            />
          ))}
        </div>
      </AgpDataState>
    </AgpAppShell>
  );
}
