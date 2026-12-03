import { useCallback, useEffect, useState } from 'react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import { agpGetHubInventory } from '../../services/agpPlatformService.js';
import { agpFormatDateTime, agpFormatKg } from '../../utils/agpFormatters.js';

export function AgpHubInventoryPage() {
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [inventory, setInventory] = useState([]);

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

  return (
    <AgpAppShell
      user={user}
      pageTitle="Hub Inventory"
      pageSubtitle="Verified received, dispatched and blocked consignments"
      dataSource={dataSource}
      onLogout={logout}
    >
      <AgpDataState
        status={status === 'success' && inventory.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadInventory}
        emptyTitle="No hub inventory records"
        emptyDescription="Verify incoming first-mile deliveries to record lots in hub inventory."
      >
        <div className="bg-surface-card border border-outline rounded-lg p-5 shadow-card">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline text-label-md text-on-surface-muted">
                  <th className="py-2.5 pr-4">Order / Batch</th>
                  <th className="py-2.5 pr-4">Crop</th>
                  <th className="py-2.5 pr-4">Quantity</th>
                  <th className="py-2.5 pr-4">Inspection</th>
                  <th className="py-2.5 pr-4">Inventory State</th>
                  <th className="py-2.5">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline text-body-md">
                {inventory.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 pr-4 font-mono text-mono-sm">
                      {inv.orderId} ({inv.batchCode})
                    </td>
                    <td className="py-3 pr-4 font-label">{inv.cropName || 'Produce Lot'}</td>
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
                  {agpFormatKg(inv.quantityKg)} {inv.cropName || 'Produce Lot'}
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
      </AgpDataState>
    </AgpAppShell>
  );
}
