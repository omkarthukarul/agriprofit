import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { useMemo, useState } from 'react';
import { AgpModal } from './AgpModal.jsx';
import { AgpReviewForm } from './AgpReviewForm.jsx';
import { agpRoleLabel } from '../utils/agpFormatters.js';

/**
 * Computes eligible review targets for a completed order per PROFILE_CONTRACT.md
 * (farmer <-> buyer, farmer <-> direct/firstMile partner, buyer <-> direct/lastMile partner).
 */
export function AgpReviewModal({ isOpen, order, actorUser, onClose, onSubmitReview }) {
  const { t } = useAgpTranslation();
  const [selectedTargetKey, setSelectedTargetKey] = useState('');
  const [submitted, setSubmitted] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const targets = useMemo(() => {
    if (!order || !actorUser) return [];
    const list = [];
    const jobs = Array.isArray(order.jobs) ? order.jobs : [];

    if (actorUser.role === 'farmer') {
      if (order.buyer) {
        list.push({
          recipientId: order.buyer.id,
          recipientName: order.buyer.displayName,
          recipientRole: order.buyer.role,
          contextKey: order.id,
          label: `${order.buyer.displayName} (${agpRoleLabel(order.buyer.role)})`,
        });
      }
      for (const job of jobs) {
        if (job.partnerId && ['direct', 'firstMile'].includes(job.legType)) {
          list.push({
            recipientId: job.partnerId,
            recipientName: job.partner?.displayName || `Delivery Partner (${job.id})`,
            recipientRole: 'deliveryPartner',
            contextKey: job.id,
            label: `${job.partner?.displayName || 'Delivery Partner'} (${job.legType} • ${job.id})`,
          });
        }
      }
    } else if (actorUser.role === 'wholesaler' || actorUser.role === 'government') {
      if (order.farmer) {
        list.push({
          recipientId: order.farmer.id,
          recipientName: order.farmer.displayName,
          recipientRole: 'farmer',
          contextKey: order.id,
          label: `${order.farmer.displayName} (Farmer)`,
        });
      }
      for (const job of jobs) {
        if (job.partnerId && ['direct', 'lastMile'].includes(job.legType)) {
          list.push({
            recipientId: job.partnerId,
            recipientName: job.partner?.displayName || `Delivery Partner (${job.id})`,
            recipientRole: 'deliveryPartner',
            contextKey: job.id,
            label: `${job.partner?.displayName || 'Delivery Partner'} (${job.legType} • ${job.id})`,
          });
        }
      }
    } else if (actorUser.role === 'deliveryPartner') {
      for (const job of jobs.filter((candidate) => candidate.partnerId === actorUser.id)) {
        const peers = [];
        if (order.farmer && ['direct', 'firstMile'].includes(job.legType)) peers.push(order.farmer);
        if (order.buyer && ['direct', 'lastMile'].includes(job.legType)) peers.push(order.buyer);
        for (const peer of peers) {
          list.push({
            recipientId: peer.id,
            recipientName: peer.displayName,
            recipientRole: peer.role,
            contextKey: job.id,
            label: `${peer.displayName} (${agpRoleLabel(peer.role)})`,
          });
        }
      }
    }

    return list.filter((target) => {
      const context = jobs.find((job) => job.id === target.contextKey)?.legType || 'trade';
      return !(order.ratings || []).some((rating) =>
        rating.reviewerId === actorUser.id &&
        rating.recipientId === target.recipientId &&
        [context, target.contextKey].includes(rating.contextKey)
      );
    });
  }, [order, actorUser]);

  const targetKey = (target) => `${order.id}:${target.recipientId}:${target.contextKey}`;
  const availableTargets = targets.filter((target) => !submitted.includes(targetKey(target)));
  const activeTarget = availableTargets.find((target) => targetKey(target) === selectedTargetKey)
    || availableTargets[0] || null;

  async function handleSubmit(payload) {
    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);
    try {
      await onSubmitReview(payload);
      if (activeTarget) setSubmitted((previous) => [...previous, targetKey(activeTarget)]);
      setSuccessMsg(`Review submitted for ${activeTarget?.recipientName || 'participant'}.`);
    } catch (err) {
      setError(err?.message || 'Unable to submit review.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AgpModal
      isOpen={isOpen}
      onClose={() => {
        setError('');
        setSuccessMsg('');
        onClose?.();
      }}
      title={t("Rate Transaction Participants")}
      subtitle={t("Verified completed order {arg0} • 1–5 stars", { arg0: order?.id || '' })}
      maxWidth="max-w-lg"
    >
      {availableTargets.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-muted">
          {successMsg || t("No eligible rating counterparts found for this order.")}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {availableTargets.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {availableTargets.map((t) => (
                <button
                  key={`${t.recipientId}-${t.contextKey}`}
                  type="button"
                  onClick={() => {
                    setSelectedTargetKey(targetKey(t));
                    setError('');
                    setSuccessMsg('');
                  }}
                  className={`min-h-[44px] px-3.5 rounded-md font-label text-label-md border ${
                    activeTarget === t
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline bg-surface text-on-surface'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ) : null}

          {successMsg ? (
            <div role="status" className="p-3 rounded-md bg-success-container text-on-success-container font-label text-label-md">
              {successMsg}
            </div>
          ) : null}

          {activeTarget ? (
            <AgpReviewForm
              orderId={order.id}
              recipientId={activeTarget.recipientId}
              contextKey={activeTarget.contextKey}
              recipientName={activeTarget.recipientName}
              recipientRole={activeTarget.recipientRole}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              error={error}
            />
          ) : null}
        </div>
      )}
    </AgpModal>
  );
}
