import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Truck } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetHubInventory,
  agpHubDispatch,
} from '../../services/agpPlatformService.js';
import { agpFormatKg } from '../../utils/agpFormatters.js';

export function AgpHubDispatchPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionMsg, setActionMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [inventory, setInventory] = useState([]);

  const loadDispatchQueue = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetHubInventory({ isDemoSession });
      setInventory(res.data || []);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, setDataSource]);

  useEffect(() => {
    loadDispatchQueue();
  }, [loadDispatchQueue]);

  async function handleDispatch(item) {
    setActionMsg('');
    setActionError('');
    setBusyOrderId(item.orderId);
    try {
      const res = await agpHubDispatch({ orderId: item.orderId }, { isDemoSession });
      setActionMsg(
        `Created last-mile delivery job ${res.data?.job?.id || ''} for order ${item.orderId}.`,
      );
      await loadDispatchQueue();
    } catch (err) {
      setActionError(err?.message || 'Unable to dispatch last-mile shipment.');
    } finally {
      setBusyOrderId(null);
    }
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Outgoing Hub Dispatch")}
      pageSubtitle={t("Create last-mile delivery jobs strictly for quality-accepted inventory")}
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
        status={status === 'success' && inventory.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadDispatchQueue}
        emptyTitle={t("No verified lots ready for dispatch")}
        emptyDescription={t("Accept incoming shipments first to generate last-mile delivery jobs.")}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {inventory.map((item) => {
            const canDispatch =
              item.status === 'received' && item.qualityStatus === 'accepted';
            return (
              <article
                key={item.id}
                className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm text-on-surface-muted">
                      {item.orderId} • {item.batchCode}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <AgpStatusBadge status={item.qualityStatus} />
                      <AgpStatusBadge status={item.status} />
                    </div>
                  </div>
                  <h2 className="font-title text-title-lg text-on-surface">
                    {agpFormatKg(item.quantityKg)} {item.cropName || t("Verified Produce")}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted">
                    {t("Buyer Destination:") + " "}{item.buyerDestination?.label || item.buyerDestination?.district}
                  </p>
                </div>

                {canDispatch ? (
                  <button
                    type="button"
                    disabled={busyOrderId === item.orderId}
                    onClick={() => handleDispatch(item)}
                    className="min-h-[44px] w-full rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container inline-flex items-center justify-center gap-2"
                  >
                    <Truck className="w-5 h-5" aria-hidden="true" />
                    <span>
                      {busyOrderId === item.orderId
                        ? t("Creating Job...")
                        : t("Dispatch Last-Mile Job")}
                    </span>
                  </button>
                ) : (
                  <div className="p-3 rounded-md bg-surface text-label-md text-on-surface-muted">
                    {item.status === 'dispatched'
                      ? t("Last-mile delivery job already dispatched.")
                      : t("Blocked from dispatch until quality verification passes.")}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </AgpDataState>
    </AgpAppShell>
  );
}
