import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Boxes, PackageCheck, Truck, Warehouse } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetHubIncoming,
  agpGetHubInventory,
  agpGetHubs,
} from '../../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpHubDashboardPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [hubs, setHubs] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [inventory, setInventory] = useState([]);

  const loadHub = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [hubsRes, incomingRes, invRes] = await Promise.all([
        agpGetHubs({ isDemoSession }),
        agpGetHubIncoming({ isDemoSession }),
        agpGetHubInventory({ isDemoSession }),
      ]);
      setHubs(hubsRes.data || []);
      setIncoming(incomingRes.data || []);
      setInventory(invRes.data || []);
      setDataSource(hubsRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, setDataSource]);

  useEffect(() => {
    loadHub();
  }, [loadHub]);

  const assignedHub =
    hubs.find((h) => h.id === user?.profile?.hubId) || hubs[0] || null;
  const readyToDispatch = inventory.filter(
    (i) => i.status === 'received' && i.qualityStatus === 'accepted',
  );

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Hub Manager Operations")}
      pageSubtitle={assignedHub?.name || t("Regional Aggregation Hub")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <Link
          to="/app/hub/incoming"
          className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center gap-2"
        >
          <span>{t("Verify Incoming")}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      }
    >
      <AgpDataState status={status} error={error} onRetry={loadHub}>
        {assignedHub ? (
          <section className="bg-primary text-on-primary rounded-lg p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-md bg-accent text-on-accent flex items-center justify-center shrink-0">
                <Warehouse className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <span className="font-label text-label-sm text-accent uppercase">{t("Assigned Hub")}</span>
                <h2 className="font-headline text-headline-md text-on-primary">
                  {assignedHub.name}
                </h2>
                <p className="font-body text-body-md text-primary-container">
                  {assignedHub.district}, {assignedHub.state}{" " + t("• Capacity")}{' '}
                  {agpFormatKg(assignedHub.capacityKg)}{" " + t("• Handling Fee")}{' '}
                  {agpFormatMoney(assignedHub.handlingFeePaise)}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/app/hub/incoming"
            className="bg-surface-card border border-outline rounded-lg p-5 shadow-card hover:shadow-card-hover flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">
                {t("Incoming First-Mile")}
              </span>
              <Truck className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {incoming.length}
            </p>
            <span className="font-label text-label-md text-secondary">
              {t("Verify arrival & quality →")}
            </span>
          </Link>

          <Link
            to="/app/hub/inventory"
            className="bg-surface-card border border-outline rounded-lg p-5 shadow-card hover:shadow-card-hover flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">
                {t("Hub Inventory Lots")}
              </span>
              <Boxes className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {inventory.length}
            </p>
            <span className="font-label text-label-md text-secondary">
              {t("View received & blocked →")}
            </span>
          </Link>

          <Link
            to="/app/hub/dispatch"
            className="bg-surface-card border border-outline rounded-lg p-5 shadow-card hover:shadow-card-hover flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">
                {t("Ready for Last-Mile")}
              </span>
              <PackageCheck className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {readyToDispatch.length}
            </p>
            <span className="font-label text-label-md text-secondary">
              {t("Dispatch outgoing jobs →")}
            </span>
          </Link>
        </section>
      </AgpDataState>
    </AgpAppShell>
  );
}
