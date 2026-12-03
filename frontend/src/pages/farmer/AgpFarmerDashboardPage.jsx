import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  IndianRupee,
  Package,
  PlusCircle,
  Star,
  CheckCircle2,
} from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpListingCard } from '../../components/AgpListingCard.jsx';
import { AgpSourceBadge } from '../../components/AgpSourceBadge.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { AgpCreateListingModal } from '../../components/AgpCreateListingModal.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateListing,
  agpGetListings,
  agpGetMandiPrices,
  agpGetOrders,
} from '../../services/agpPlatformService.js';
import {
  agpFormatDate,
  agpFormatKg,
  agpFormatMoney,
} from '../../utils/agpFormatters.js';

export function AgpFarmerDashboardPage() {
  const navigate = useNavigate();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [mandiPrices, setMandiPrices] = useState([]);
  const [ordersSource, setOrdersSource] = useState('live');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [listingsRes, ordersRes, mandiRes] = await Promise.all([
        agpGetListings({ mine: 'true' }, { isDemoSession }),
        agpGetOrders({}, { isDemoSession, actorUser: user }),
        agpGetMandiPrices({ state: user?.state }, { isDemoSession }),
      ]);
      setListings(listingsRes.data || []);
      setOrders(ordersRes.data || []);
      setMandiPrices(mandiRes.data || []);
      setOrdersSource(ordersRes.dataSource || 'live');
      const hasAnyDemo = [listingsRes, ordersRes, mandiRes].some(
        (r) => r.dataSource === 'demo-mock',
      );
      setDataSource(hasAnyDemo ? 'demo-mock' : 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [user, isDemoSession, setDataSource]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleCreateListing(payload) {
    await agpCreateListing(payload, { isDemoSession, actorUser: user });
    await loadDashboard();
  }

  const activeListings = listings.filter((l) => l.status === 'active');
  const totalStockKg = activeListings.reduce((acc, l) => acc + (Number(l.availableKg) || 0), 0);
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const totalEarningsPaise = completedOrders.reduce(
    (acc, o) => acc + (Number(o.totalPaise) || 0),
    0,
  );

  return (
    <AgpAppShell
      user={user}
      pageTitle="Farmer Dashboard"
      pageSubtitle={user?.profile?.farmName || `${user?.district || 'Maharashtra'} Farm`}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container inline-flex items-center gap-2"
        >
          <PlusCircle className="w-5 h-5" aria-hidden="true" />
          <span>Create Listing</span>
        </button>
      }
    >
      <AgpDataState status={status} error={error} onRetry={loadDashboard}>
        {/* KPI Cards */}
        <section aria-label="Key metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <article className="bg-surface-card border border-outline rounded-lg p-4 sm:p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">Completed Sales</span>
              <IndianRupee className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-md sm:text-headline-lg text-on-surface agp-tabular">
              {agpFormatMoney(totalEarningsPaise)}
            </p>
            <span className="font-body text-label-sm sm:text-body-md text-success">
              {completedOrders.length} settled deals
            </span>
          </article>

          <article className="bg-surface-card border border-outline rounded-lg p-4 sm:p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">Active Listings</span>
              <Package className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-md sm:text-headline-lg text-on-surface agp-tabular">
              {activeListings.length}
            </p>
            <span className="font-body text-label-sm sm:text-body-md text-on-surface-muted agp-tabular">
              {agpFormatKg(totalStockKg)} total stock
            </span>
          </article>

          <article className="bg-surface-card border border-outline rounded-lg p-4 sm:p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">Active Orders</span>
              <CheckCircle2 className="w-5 h-5 text-secondary" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-md sm:text-headline-lg text-on-surface agp-tabular">
              {orders.length}
            </p>
            <span className="font-body text-label-sm sm:text-body-md text-on-surface-muted">
              {orders.filter((o) => o.status === 'pending').length} pending confirmation
            </span>
          </article>

          <article className="bg-surface-card border border-outline rounded-lg p-4 sm:p-5 shadow-card flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">Farmer Rating</span>
              <Star className="w-5 h-5 text-accent fill-accent" aria-hidden="true" />
            </div>
            <p className="font-headline text-headline-md sm:text-headline-lg text-on-surface agp-tabular">
              {typeof user?.ratingAverage === 'number'
                ? `${user.ratingAverage.toFixed(1)} / 5`
                : 'Not yet rated'}
            </p>
            <span className="font-body text-label-sm sm:text-body-md text-on-surface-muted">
              {user?.ratingCount || 0} verified reviews
            </span>
          </article>
        </section>

        {/* Profit Recommendation Banner + Mandi Reference Prices */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-5 bg-primary text-on-primary rounded-lg p-6 flex flex-col justify-between gap-4 shadow-card">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-accent text-on-accent font-label text-label-md">
                  Profit Optimizer
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-secondary text-primary-container font-label text-label-sm">
                  Simulated Estimate
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-on-primary">
                Earn +₹2,000 more on 1,000 kg Red Onion via Hub
              </h2>
              <p className="font-body text-body-md text-primary-container">
                Compare direct mandi benchmarks against Pune APMC Hub consolidation before confirming
                bulk orders.
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-secondary gap-3">
              <div>
                <span className="font-label text-label-sm text-primary-container block">
                  Sample Benchmark Net
                </span>
                <span className="font-headline text-headline-md text-accent agp-tabular">
                  ₹25,500 vs ₹23,500
                </span>
              </div>
              <Link
                to="/app/farmer/profit"
                className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center gap-1.5 hover:bg-accent-container shrink-0"
              >
                <span>Compare Routes</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <article className="lg:col-span-7 bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-4 shadow-card">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-title-lg text-on-surface">Mandi Reference Prices</h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Benchmark regional rates for comparison
                </p>
              </div>
              <AgpSourceBadge source="e-NAM Ref (Demo)" isSimulated />
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {mandiPrices.slice(0, 3).map((mp) => (
                <div
                  key={mp.id}
                  className="p-4 rounded-md bg-surface border border-outline flex flex-col gap-1"
                >
                  <span className="font-label text-label-md text-on-surface-muted">
                    {mp.marketName}
                  </span>
                  <span className="font-title text-title-md text-on-surface">{mp.cropName}</span>
                  <span className="font-headline text-headline-md text-primary agp-tabular mt-1">
                    {agpFormatMoney(mp.pricePerKgPaise, { decimals: true })} / kg
                  </span>
                  <span className="font-body text-label-sm text-on-surface-muted">
                    Observed {agpFormatDate(mp.observedAt)}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </section>

        {/* Active Listings Preview + Recent Orders */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-on-surface">Active Crop Listings</h2>
              <Link
                to="/app/farmer/listings"
                className="font-label text-label-lg text-secondary hover:underline min-h-[44px] inline-flex items-center"
              >
                View all ({listings.length})
              </Link>
            </div>

            {listings.length === 0 ? (
              <AgpDataState
                status="empty"
                emptyTitle="No crop listings yet"
                emptyDescription="Create your first B2B produce lot so wholesalers and government procurement teams can place bulk orders."
                emptyAction={
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg"
                  >
                    Create First Listing
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {listings.slice(0, 3).map((listing) => (
                  <AgpListingCard
                    key={listing.id}
                    listing={listing}
                    onOptimize={(l) => navigate(`/app/farmer/profit?listingId=${l.id}`)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-title-lg text-on-surface">Recent Orders</h2>
                <Link
                  to="/app/farmer/orders"
                  className="font-label text-label-lg text-secondary hover:underline min-h-[44px] inline-flex items-center"
                >
                  All orders
                </Link>
              </div>
              {ordersSource === 'demo-mock' ? (
                <div>
                  <AgpSourceBadge source="demo-mock" isSimulated />
                </div>
              ) : null}
            </div>

            <div className="bg-surface-card border border-outline rounded-lg p-5 flex flex-col gap-4 shadow-card">
              {orders.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-muted">
                  Incoming bulk orders from buyers will appear here.
                </p>
              ) : (
                orders.slice(0, 3).map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col gap-1.5 pb-4 last:pb-0 border-b last:border-b-0 border-outline"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-sm text-on-surface-muted">{order.id}</span>
                      <AgpStatusBadge status={order.status} />
                    </div>
                    <p className="font-title text-title-md text-on-surface">
                      {agpFormatKg(order.quantityKg)} {order.cropName} →{' '}
                      {order.destination?.district}
                    </p>
                    <p className="font-body text-body-md text-on-surface-muted agp-tabular">
                      {order.buyer?.displayName || 'Buyer'} • {agpFormatMoney(order.totalPaise)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </AgpDataState>

      <AgpCreateListingModal
        isOpen={isCreateOpen}
        user={user}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateListing}
      />
    </AgpAppShell>
  );
}
