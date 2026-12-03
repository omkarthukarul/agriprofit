import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import { agpGetHubInventory, agpHubReinspect } from '../../services/agpPlatformService.js';
import { agpFormatDateTime, agpFormatKg } from '../../utils/agpFormatters.js';

export function AgpHubInventoryPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [reinspectionMessage, setReinspectionMessage] = useState('');
  const [reinspectionError, setReinspectionError] = useState('');
  const [busy, setBusy] = useState(null);

  const loadInventory = useCallback(async () => {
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
    loadInventory();
  }, [loadInventory]);

  async function handleReinspection(event, item) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(item.orderId);
    setReinspectionMessage('');
    setReinspectionError('');
    try {
      await agpHubReinspect({
        orderId: item.orderId,
        quantityKg: Number(formData.get('quantityKg')),
        inspectionNote: String(formData.get('inspectionNote') || '').trim(),
      });
      setReinspectionMessage('Reinspection recorded. The shipment is ready for dispatch.');
      await loadInventory();
    } catch (err) {
      setReinspectionError(err?.message || 'Unable to record reinspection.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Hub Inventory")}
      pageSubtitle={t("Verified received, dispatched and blocked consignments")}
      dataSource={dataSource}
      onLogout={logout}
    >
      {reinspectionMessage ? <p role="status" className="text-primary">{reinspectionMessage}</p> : null}
      {reinspectionError ? <p role="alert" className="text-error">{reinspectionError}</p> : null}
      <AgpDataState
        status={status === 'success' && inventory.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadInventory}
        emptyTitle={t("No hub inventory records")}
        emptyDescription={t("Verify incoming first-mile deliveries to record lots in hub inventory.")}
      >
        <div className="bg-surface-card border border-outline rounded-lg p-5 shadow-card">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline text-label-md text-on-surface-muted">
                  <th className="py-2.5 pr-4">{t("Order / Batch")}</th>
                  <th className="py-2.5 pr-4">{t("Crop")}</th>
                  <th className="py-2.5 pr-4">{t("Quantity")}</th>
                  <th className="py-2.5 pr-4">{t("Inspection")}</th>
                  <th className="py-2.5 pr-4">{t("Inventory State")}</th>
                  <th className="py-2.5">{t("Recorded")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline text-body-md">
                {inventory.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 pr-4 font-mono text-mono-sm">
                      {inv.orderId} ({inv.batchCode})
                    </td>
                    <td className="py-3 pr-4 font-label">{inv.cropName || t("Produce Lot")}</td>
                    <td className="py-3 pr-4 agp-tabular">{agpFormatKg(inv.quantityKg)}</td>
                    <td className="py-3 pr-4">
                      <AgpStatusBadge status={inv.qualityStatus} />
                    </td>
                    <td className="py-3 pr-4">
                      <AgpStatusBadge status={inv.status} />
                    </td>
                    <td className="py-3 text-on-surface-muted">{agpFormatDateTime(inv.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-3">
            {inventory.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-md bg-surface border border-outline flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-on-surface-muted">
                    {inv.orderId} • {inv.batchCode}
                  </span>
                  <AgpStatusBadge status={inv.status} />
                </div>
                <p className="font-title text-title-md text-on-surface">
                  {agpFormatKg(inv.quantityKg)} {inv.cropName || t("Produce Lot")}
                </p>
                <div className="flex items-center justify-between">
                  <AgpStatusBadge status={inv.qualityStatus} />
                  <span className="text-label-sm text-on-surface-muted">
                    {agpFormatDateTime(inv.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        {!isDemoSession ? inventory.filter((item) => item.status === 'blocked').map((item) => (
          <form key={item.id} onSubmit={(event) => handleReinspection(event, item)} className="bg-surface-card p-5 rounded-lg border border-outline grid gap-3">
            <h2 className="font-title">{t("Reinspect held shipment")}</h2>
            <p>{item.cropName} • {item.batchCode}</p>
            {item.inspectionNote ? <p className="text-on-surface-muted">{item.inspectionNote}</p> : null}
            <p>{t("Expected quantity:") + " "}{agpFormatKg(item.expectedQuantityKg)}</p>
            <label className="grid gap-1">
              <span>{t("Verified quantity (kg)")}</span>
              <input name="quantityKg" type="number" required min="0" step="1" className="min-h-[44px] px-3 rounded-md border border-outline bg-surface" />
            </label>
            <label className="grid gap-1">
              <span>{t("Reinspection findings")}</span>
              <textarea name="inspectionNote" required maxLength={500} className="min-h-[44px] px-3 py-2 rounded-md border border-outline bg-surface" />
            </label>
            <button type="submit" disabled={busy !== null} className="min-h-[44px] px-3 rounded-md bg-accent text-on-accent disabled:opacity-50">{busy === item.orderId ? t("Saving...") : t("Verify and release hold")}</button>
          </form>
        )) : null}
      </AgpDataState>
    </AgpAppShell>
  );
}
