import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetSamples,
  agpUpdateSampleStatus,
} from '../../services/agpPlatformService.js';
import { agpFormatDateTime } from '../../utils/agpFormatters.js';

export function AgpSamplesPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [samples, setSamples] = useState([]);

  const loadSamples = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetSamples({ isDemoSession, actorUser: user });
      setSamples(res.data || []);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadSamples();
  }, [loadSamples]);

  async function handleStatusTransition(sample, nextStatus) {
    setActionError('');
    setBusyId(sample.id);
    try {
      await agpUpdateSampleStatus(sample.id, nextStatus, { isDemoSession });
      await loadSamples();
    } catch (err) {
      setActionError(err?.message || 'Unable to update sample status.');
    } finally {
      setBusyId(null);
    }
  }

  const isBuyer = user?.role === 'wholesaler' || user?.role === 'government';

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Batch-Linked Sample Requests")}
      pageSubtitle={t("Quality evaluation requests linked directly to produce batches")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        isBuyer ? (
          <Link
            to="/app/marketplace"
            className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center"
          >
            {t("Browse Lots")}
          </Link>
        ) : null
      }
    >
      {actionError ? (
        <div role="alert" className="p-3.5 rounded-md bg-error-container text-on-error-container font-label text-label-md">
          {actionError}
        </div>
      ) : null}

      <AgpDataState
        status={status === 'success' && samples.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadSamples}
        emptyTitle={t("No batch sample requests yet")}
        emptyDescription={t("Sample requests are optional batch quality checks and never trigger automatic bulk orders.")}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {samples.map((sample) => (
            <article
              key={sample.id}
              className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-on-surface-muted">
                    {sample.id}{" " + t("• Batch") + " "}{sample.batchCode}
                  </span>
                  <AgpStatusBadge status={sample.status} />
                </div>
                <h2 className="font-title text-title-lg text-on-surface">
                  {sample.cropName || t("Produce Batch Sample")}
                </h2>
                {sample.note ? (
                  <p className="font-body text-body-md text-on-surface-muted">{sample.note}</p>
                ) : null}
                <span className="font-body text-label-sm text-on-surface-muted">
                  {t("Requested") + " "}{agpFormatDateTime(sample.createdAt)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-outline">
                {user?.role === 'farmer' && sample.status === 'requested' ? (
                  <>
                    <button
                      type="button"
                      disabled={busyId === sample.id}
                      onClick={() => handleStatusTransition(sample, 'accepted')}
                      className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-md"
                    >
                      {t("Accept Sample")}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sample.id}
                      onClick={() => handleStatusTransition(sample, 'rejected')}
                      className="min-h-[44px] px-4 rounded-md border border-error/40 text-error font-label text-label-md"
                    >
                      {t("Decline")}
                    </button>
                  </>
                ) : null}

                {user?.role === 'farmer' && sample.status === 'accepted' ? (
                  <button
                    type="button"
                    disabled={busyId === sample.id}
                    onClick={() => handleStatusTransition(sample, 'sent')}
                    className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md"
                  >
                    {t("Mark Sample Dispatched")}
                  </button>
                ) : null}

                {isBuyer && sample.status === 'sent' ? (
                  <>
                    <button
                      type="button"
                      disabled={busyId === sample.id}
                      onClick={() => handleStatusTransition(sample, 'approved')}
                      className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-md"
                    >
                      {t("Approve Sample")}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sample.id}
                      onClick={() => handleStatusTransition(sample, 'rejected')}
                      className="min-h-[44px] px-4 rounded-md border border-error/40 text-error font-label text-label-md"
                    >
                      {t("Reject Sample")}
                    </button>
                  </>
                ) : null}

                {isBuyer && sample.status === 'approved' ? (
                  <Link
                    to="/app/marketplace"
                    className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center"
                  >
                    {t("Order Batch in Marketplace →")}
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </AgpDataState>
    </AgpAppShell>
  );
}
