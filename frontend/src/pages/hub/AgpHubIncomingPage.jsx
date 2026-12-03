import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetHubIncoming,
  agpHubReceive,
} from '../../services/agpPlatformService.js';
import { agpFormatKg } from '../../utils/agpFormatters.js';

export function AgpHubIncomingPage() {
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionMsg, setActionMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [incoming, setIncoming] = useState([]);

  const loadIncoming = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetHubIncoming({ isDemoSession });
      setIncoming(res.data || []);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, setDataSource]);

  useEffect(() => {
    loadIncoming();
  }, [loadIncoming]);

  async function handleReceive(job, qualityStatus) {
    setActionError('');
    setActionMsg('');
    setBusyOrderId(job.orderId);
    try {
      await agpHubReceive(
        { orderId: job.orderId, quantityKg: job.quantityKg, qualityStatus },
        { isDemoSession },
      );
      setActionMsg(
        qualityStatus === 'accepted'
          ? `Verified receipt for order ${job.orderId} (${agpFormatKg(job.quantityKg)}). Ready for dispatch.`
          : `Inspection rejected for order ${job.orderId}. Inventory blocked from last-mile dispatch.`,
      );
      await loadIncoming();
    } catch (err) {
      setActionError(err?.message || 'Failed to record hub receipt.');
    } finally {
      setBusyOrderId(null);
    }
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle="Incoming Hub Shipments"
      pageSubtitle="Verify first-mile farm deliveries before last-mile dispatch"
      dataSource={dataSource}
      onLogout={logout}
    >
      {actionMsg ? (
        <div role="status" className="p-3.5 rounded-md bg-success-container text-on-success-container font-label text-label-md">
          {actionMsg}
        </div>
      ) : null}
      {actionError ? (
        <div role="alert" className="p-3.5 rounded-md bg-error-container text-on-error-container font-label text-label-md">
          {actionError}
        </div>
      ) : null}

      <AgpDataState
        status={status === 'success' && incoming.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadIncoming}
        emptyTitle="No incoming first-mile shipments awaiting verification"
        emptyDescription="When first-mile delivery jobs arrive at your assigned hub, inspect quality and confirm receipt here."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {incoming.map((job) => (
            <article
              key={job.id}
              className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-on-surface-muted">
                    Order {job.orderId} • Job {job.id}
                  </span>
                  <AgpStatusBadge status={job.status} />
                </div>
                <h2 className="font-title text-title-lg text-on-surface">
                  {agpFormatKg(job.quantityKg)} {job.cropName || 'Produce Batch'}
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  From {job.pickup?.label || job.pickup?.district} →{' '}
                  {job.destination?.label || job.destination?.district}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-outline">
                <button
                  type="button"
                  disabled={busyOrderId === job.orderId}
                  onClick={() => handleReceive(job, 'accepted')}
                  className="min-h-[44px] px-3 rounded-md bg-accent text-on-accent font-label text-label-md hover:bg-accent-container inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Accept &amp; Receive</span>
                </button>
                <button
                  type="button"
                  disabled={busyOrderId === job.orderId}
                  onClick={() => handleReceive(job, 'rejected')}
                  className="min-h-[44px] px-3 rounded-md border border-error/40 text-error hover:bg-error-container/40 font-label text-label-md inline-flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Reject Quality</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </AgpDataState>
    </AgpAppShell>
  );
}
