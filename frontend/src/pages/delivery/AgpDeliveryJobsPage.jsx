import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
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

  const filtered = jobs.filter((j) => (legFilter === 'all' ? true : j.legType === legFilter));

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Available Delivery Jobs")}
      pageSubtitle={t("Atomic first-come-first-served dispatch board")}
      dataSource={dataSource}
      onLogout={logout}
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: `All (${jobs.length})` },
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
            {tab.label}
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
        emptyTitle={t("No open delivery jobs")}
        emptyDescription={t("Check back soon as farmers confirm bulk orders or hubs dispatch last-mile consignments.")}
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
