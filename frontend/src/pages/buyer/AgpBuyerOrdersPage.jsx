import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Truck, ShieldCheck } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpOrderCard } from '../../components/AgpOrderCard.jsx';
import { AgpReviewModal } from '../../components/AgpReviewModal.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateReview,
  agpGetOrders,
  agpTransitionOrder,
} from '../../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

const AGP_BUYER_ORDER_TABS = ['all', 'pending', 'confirmed', 'inTransit', 'delivered', 'completed'];

export function AgpBuyerOrdersPage() {
  const { t } = useAgpTranslation();
  const navigate = useNavigate();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState(null);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [reviewOrder, setReviewOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetOrders(
        statusFilter === 'all' ? {} : { status: statusFilter },
        { isDemoSession, actorUser: user },
      );
      setOrders(res.data || []);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [statusFilter, isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleOrderAction(order, action) {
    setActionError('');
    setBusyAction(`${order.id}:${action}`);
    try {
      await agpTransitionOrder(order.id, action, { isDemoSession });
      await loadOrders();
    } catch (err) {
      setActionError(err?.message || `Unable to ${action} order.`);
    } finally {
      setBusyAction(null);
    }
  }

  function getBuyerActions(order) {
    const actions = [];
    if (order.status === 'pending' || (!isDemoSession && order.status === 'confirmed' && order.jobs?.every((job) => ['available', 'accepted'].includes(job.status)))) actions.push('cancel');
    if (order.status === 'delivered') actions.push('complete');
    return actions;
  }

  const featuredOrder = orders.find((o) => ['confirmed', 'inTransit', 'delivered'].includes(o.status));

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("My Bulk Orders")}
      pageSubtitle={t("Track delivery legs, confirm receipt and submit verified ratings")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <Link
          to="/app/marketplace"
          className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container inline-flex items-center"
        >
          {t("New Bulk Order")}
        </Link>
      }
    >
      {/* Featured Active Timeline matching Stitch */}
      {featuredOrder ? (
        <section className="bg-surface-card border border-outline rounded-lg p-5 sm:p-6 shadow-card flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-on-surface">
                {t("Active Bulk Order Timeline •")}{' '}
                <span className="font-mono text-mono-sm">{featuredOrder.id}</span>
              </h2>
              <p className="font-body text-body-md text-on-surface-muted agp-tabular">
                {agpFormatKg(featuredOrder.quantityKg)} {featuredOrder.cropName} •{' '}
                {agpFormatMoney(featuredOrder.totalPaise)}{" " + t("• Dest:")}{' '}
                {featuredOrder.destination?.district}
              </p>
            </div>
            <AgpStatusBadge status={featuredOrder.status} />
          </header>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
            {[
              { label: 'Order Confirmed', done: true, icon: Check },
              {
                label: 'Pickup Started',
                done: ['inTransit', 'delivered', 'completed'].includes(featuredOrder.status),
                icon: Check,
              },
              {
                label: 'In Transit',
                done: ['inTransit', 'delivered', 'completed'].includes(featuredOrder.status),
                active: featuredOrder.status === 'inTransit',
                icon: Truck,
              },
              {
                label: 'Delivered & Settled',
                done: ['completed'].includes(featuredOrder.status),
                active: featuredOrder.status === 'delivered',
                icon: ShieldCheck,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      step.active
                        ? 'bg-accent text-on-accent'
                        : step.done
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface border border-outline text-on-surface-muted'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span
                    className={`font-label text-label-md ${
                      step.done || step.active ? 'text-on-surface' : 'text-on-surface-muted'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {AGP_BUYER_ORDER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`min-h-[44px] px-4 rounded-full font-label text-label-md capitalize ${
              statusFilter === tab
                ? 'bg-primary text-on-primary'
                : 'bg-surface-card border border-outline text-on-surface hover:bg-surface-subtle'
            }`}
          >
            {tab === 'inTransit' ? t("In Transit") : tab}
          </button>
        ))}
      </div>

      {actionError ? (
        <div role="alert" className="p-3.5 rounded-md bg-error-container text-on-error-container font-label text-label-md">
          {actionError}
        </div>
      ) : null}

      <AgpDataState
        status={status === 'success' && orders.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadOrders}
        emptyTitle={t("No bulk orders found")}
        emptyDescription={t("Browse verified farmer listings in the Marketplace to place a B2B/B2G bulk order.")}
      >
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <AgpOrderCard
              key={order.id}
              order={order}
              allowedActions={getBuyerActions(order)}
              busyAction={busyAction}
              onAction={handleOrderAction}
              onViewProfile={(profile) => navigate(`/app/profiles/${profile.id}`)}
              onRateParticipant={(o) => setReviewOrder(o)}
            />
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
