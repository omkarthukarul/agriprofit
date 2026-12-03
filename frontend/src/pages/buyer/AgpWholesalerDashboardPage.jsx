import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, FlaskConical, IndianRupee, Store } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetListings,
  agpGetOrders,
  agpGetSamples,
} from '../../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpWholesalerDashboardPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [samples, setSamples] = useState([]);
  const [listingCount, setListingCount] = useState(0);

  const loadData = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [ordersRes, samplesRes, listingsRes] = await Promise.all([
        agpGetOrders({}, { isDemoSession, actorUser: user }),
        agpGetSamples({ isDemoSession, actorUser: user }),
        agpGetListings({}, { isDemoSession }),
      ]);
      setOrders(ordersRes.data || []);
      setSamples(samplesRes.data || []);
      setListingCount((listingsRes.data || []).length);
      setDataSource(ordersRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalSpendPaise = orders
    .filter((o) => !['rejected', 'cancelled'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.totalPaise) || 0), 0);

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Wholesaler Portal")}
      pageSubtitle={user?.profile?.organizationName || t("Bulk B2B Buyer")}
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
      <AgpDataState status={status} error={error} onRetry={loadData}>
        {!user?.profile?.receivingAddress ? (
          <div className="p-4 rounded-lg bg-warning-container text-on-warning-container flex flex-wrap items-center justify-between gap-3">
            <span className="font-label text-label-md">
              {t("Add your receiving warehouse address in Profile before placing bulk orders.")}
            </span>
            <Link
              to="/app/profile"
              className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center"
            >
              {t("Update Address")}
            </Link>
          </div>
        ) : null}

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">{t("Committed Volume")}</span>
              <IndianRupee className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {agpFormatMoney(totalSpendPaise)}
            </p>
            <span className="font-body text-body-md text-on-surface-muted">
              {t("Across") + " "}{orders.length}{" " + t("bulk orders")}
            </span>
          </article>

          <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">{t("Active Listings")}</span>
              <Store className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {listingCount}
            </p>
            <Link to="/app/marketplace" className="font-label text-label-md text-secondary hover:underline">
              {t("Explore produce lots →")}
            </Link>
          </article>

          <article className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">{t("Sample Requests")}</span>
              <FlaskConical className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface agp-tabular">
              {samples.length}
            </p>
            <Link to="/app/samples" className="font-label text-label-md text-secondary hover:underline">
              {t("Manage batch samples →")}
            </Link>
          </article>
        </section>

        <section className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-on-surface">{t("Recent Bulk Orders")}</h2>
            <Link
              to="/app/orders"
              className="font-label text-label-lg text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>{t("Manage all orders")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-6 text-center text-on-surface-muted flex flex-col items-center gap-2">
              <ClipboardList className="w-6 h-6 text-secondary" aria-hidden="true" />
              <p>{t("No bulk orders placed yet. Start in the B2B Marketplace.")}</p>
            </div>
          ) : (
            <div className="divide-y divide-outline">
              {orders.slice(0, 4).map((order) => (
                <div
                  key={order.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-mono-sm text-on-surface-muted">
                        {order.id}
                      </span>
                      <AgpStatusBadge status={order.status} />
                    </div>
                    <p className="font-title text-title-md text-on-surface mt-1">
                      {agpFormatKg(order.quantityKg)} {order.cropName}
                    </p>
                    <p className="font-body text-body-md text-on-surface-muted">
                      {t("Farmer:") + " "}{order.farmer?.displayName || t("Producer")}{" " + t("• Dest:")}{' '}
                      {order.destination?.district}
                    </p>
                  </div>
                  <span className="font-headline text-title-lg text-primary agp-tabular">
                    {agpFormatMoney(order.totalPaise)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </AgpDataState>
    </AgpAppShell>
  );
}
