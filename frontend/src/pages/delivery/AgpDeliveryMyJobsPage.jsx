import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpJobCard } from '../../components/AgpJobCard.jsx';
import { AgpReviewModal } from '../../components/AgpReviewModal.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateReview,
  agpGetDeliveryJobs,
  agpGetOrderById,
  agpUpdateJobStatus,
} from '../../services/agpPlatformService.js';

export function AgpDeliveryMyJobsPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [reviewOrder, setReviewOrder] = useState(null);

  const loadMyJobs = useCallback(async () => {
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
    loadMyJobs();
  }, [loadMyJobs]);

  async function handleStatusChange(job, nextStatus) {
    setActionError('');
    setBusyId(job.id);
    try {
      await agpUpdateJobStatus(job.id, nextStatus, { isDemoSession });
      await loadMyJobs();
    } catch (err) {
      setActionError(err?.message || 'Unable to update job status.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleOpenRating(job) {
    setActionError('');
    try {
      const orderRes = await agpGetOrderById(job.orderId, { isDemoSession });
      if (!orderRes.data || orderRes.data.status !== 'completed') {
        setActionError('Ratings unlock once the buyer confirms receipt and marks the order completed.');
        return;
      }
      setReviewOrder(orderRes.data);
    } catch (err) {
      setActionError(err?.message || 'Could not load order details for rating.');
    }
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("My Assigned Jobs")}
      pageSubtitle={t("Update pickup and delivery completion milestones")}
      dataSource={dataSource}
      onLogout={logout}
    >
      {actionError ? (
        <div role="alert" className="p-3.5 rounded-md bg-error-container text-on-error-container font-label text-label-md">
          {actionError}
        </div>
      ) : null}

      <AgpDataState
        status={status === 'success' && jobs.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadMyJobs}
        emptyTitle={t("No accepted jobs yet")}
        emptyDescription={t("Accept an available transport job to track farm pickup and delivery milestones.")}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jobs.map((job) => (
            <div key={job.id} className="flex flex-col gap-2">
              <AgpJobCard
                job={job}
                busyId={busyId}
                onStatusChange={handleStatusChange}
              />
              {job.status === 'delivered' ? (
                <button
                  type="button"
                  onClick={() => handleOpenRating(job)}
                  className="min-h-[44px] rounded-md border border-primary text-primary hover:bg-primary-container/40 font-label text-label-md"
                >
                  {t("Rate Farmer / Buyer (if order completed)")}
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </AgpDataState>

      <AgpReviewModal
        isOpen={Boolean(reviewOrder)}
        order={reviewOrder}
        actorUser={user}
        onClose={() => setReviewOrder(null)}
        onSubmitReview={(payload) =>
          agpCreateReview(payload, { isDemoSession, actorUser: user })
        }
      />
    </AgpAppShell>
  );
}
