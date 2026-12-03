import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ClipboardList, Landmark, Store } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetOrders,
  agpGetRequirements,
} from '../../services/agpPlatformService.js';
import { agpFormatDate, agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpGovernmentDashboardPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [requirements, setRequirements] = useState([]);

  const loadGovHome = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [ordersRes, reqRes] = await Promise.all([
        agpGetOrders({}, { isDemoSession, actorUser: user }),
        agpGetRequirements({ isDemoSession }),
      ]);
      setOrders(ordersRes.data || []);
      setRequirements(reqRes.data || []);
      setDataSource(ordersRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadGovHome();
  }, [loadGovHome]);

  const totalCommitted = orders
    .filter((o) => !['rejected', 'cancelled'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.totalPaise) || 0), 0);

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Government Procurement Portal")}
      pageSubtitle={user?.profile?.organizationName || t("Institutional Buyer")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <Link
          to="/app/marketplace"
          className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container inline-flex items-center gap-2"
        >
          <Store className="w-5 h-5" aria-hidden="true" />
          <span>{t("Browse Marketplace")}</span>
        </Link>
      }
    >
      <AgpDataState status={status} error={error} onRetry={loadGovHome}>
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/app/government/procurement"
            className="bg-surface-card border border-outline rounded-lg p-5 shadow-card hover:shadow-card-hover flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">
                {t("Open Requirements")}
              </span>
              <Landmark className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {requirements.filter((r) => r.status === 'open').length}
            </p>
            <span className="font-label text-label-md text-secondary">
              {t("Publish & manage requirements →")}
            </span>
          </Link>

          <Link
            to="/app/orders"
            className="bg-surface-card border border-outline rounded-lg p-5 shadow-card hover:shadow-card-hover flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">
                {t("Procurement Spend")}
              </span>
              <ClipboardList className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {agpFormatMoney(totalCommitted)}
            </p>
            <span className="font-label text-label-md text-secondary">
              {orders.length}{" " + t("institutional orders →")}
            </span>
          </Link>

          <Link
            to="/app/government/analytics"
            className="bg-primary text-on-primary rounded-lg p-5 shadow-card flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-primary-container">
                {t("Aggregate Analytics")}
              </span>
              <BarChart3 className="w-5 h-5 text-accent" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-accent">{t("View Insights")}</p>
            <span className="font-body text-body-md text-primary-container">
              {t("Volume & trade by crop and district →")}
            </span>
          </Link>
        </section>

        <section className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-on-surface">
              {t("Active Procurement Requirements")}
            </h2>
            <Link
              to="/app/government/procurement"
              className="font-label text-label-lg text-secondary hover:underline"
            >
              {t("Manage all →")}
            </Link>
          </div>
          {requirements.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-muted">
              {t("No procurement requirements published yet.")}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {requirements.slice(0, 4).map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-md bg-surface border border-outline flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="font-title text-title-md text-on-surface block">
                      {req.cropName} ({agpFormatKg(req.quantityKg)})
                    </span>
                    <span className="font-body text-label-sm text-on-surface-muted">
                      {req.district}{" " + t("• Deadline") + " "}{agpFormatDate(req.deadline)}
                    </span>
                  </div>
                  <AgpStatusBadge status={req.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </AgpDataState>
    </AgpAppShell>
  );
}
