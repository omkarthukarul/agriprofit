import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpOrderCard } from '../../components/AgpOrderCard.jsx';
import { AgpConfirmOrderModal } from '../../components/AgpConfirmOrderModal.jsx';
import { AgpReviewModal } from '../../components/AgpReviewModal.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateReview,
  agpGetOrders,
  agpTransitionOrder,
} from '../../services/agpPlatformService.js';

const AGP_FARMER_ORDER_TABS = ['all', 'pending', 'confirmed', 'inTransit', 'delivered', 'completed'];

export function AgpFarmerOrdersPage() {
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
  const [routeOrder, setRouteOrder] = useState(null);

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

  async function handleOrderAction(order, action, optionId) {
    if (action === 'confirm' && !optionId) {
      setRouteOrder(order);
      return;
    }
    setActionError('');
    setBusyAction(`${order.id}:${action}`);
    try {
      await agpTransitionOrder(order.id, action, { isDemoSession, optionId });
      if (action === 'confirm') setRouteOrder(null);
      await loadOrders();
    } catch (err) {
      if (action === 'confirm') throw err;
      setActionError(err?.message || `Failed to ${action} order.`);
    } finally {
      setBusyAction(null);
    }
  }

  function getAllowedActions(order) {
    if (order.status === 'pending') {
      return ['confirm', 'reject'];
    }
    return [];
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Farmer Orders")}
      pageSubtitle={t("Confirm incoming bulk orders, inspect routes and rate buyers")}
      dataSource={dataSource}
      onLogout={logout}
    >
      <div className="flex flex-wrap items-center gap-2">
        {AGP_FARMER_ORDER_TABS.map((tab) => (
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
        emptyTitle={t("No orders in this status")}
        emptyDescription={t("When wholesalers or government buyers place bulk orders on your lots, they appear here for confirmation.")}
      >
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <AgpOrderCard
              key={order.id}
              order={order}
              allowedActions={getAllowedActions(order)}
              busyAction={busyAction}
              onAction={handleOrderAction}
              onViewProfile={(profile) => navigate(`/app/profiles/${profile.id}`)}
              onRateParticipant={(o) => setReviewOrder(o)}
            />
          ))}
        </div>
      </AgpDataState>

      {routeOrder ? (
        <AgpConfirmOrderModal
          key={routeOrder.id}
          order={routeOrder}
          isDemoSession={isDemoSession}
          onClose={() => setRouteOrder(null)}
          onConfirm={(optionId) => handleOrderAction(routeOrder, 'confirm', optionId)}
        />
      ) : null}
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
