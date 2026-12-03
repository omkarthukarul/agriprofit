import { useMemo, useState } from 'react';
import { AgpModal } from './AgpModal.jsx';
import { AgpReviewForm } from './AgpReviewForm.jsx';
import { agpRoleLabel } from '../utils/agpFormatters.js';

/**
 * Computes eligible review targets for a completed order per PROFILE_CONTRACT.md
 * (farmer <-> buyer, farmer <-> direct/firstMile partner, buyer <-> direct/lastMile partner).
 */
export function AgpReviewModal({ isOpen, order, actorUser, onClose, onSubmitReview }) {
  const [selectedTargetIdx, setSelectedTargetIdx] = useState(0);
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
      const relevantJob = jobs.find((j) => j.partnerId === actorUser.id) || jobs[0];
      const ctxKey = relevantJob?.id || order.id;
      if (order.farmer && (!relevantJob || ['direct', 'firstMile'].includes(relevantJob.legType))) {
        list.push({
          recipientId: order.farmer.id,
          recipientName: order.farmer.displayName,
          recipientRole: 'farmer',
          contextKey: ctxKey,
          label: `${order.farmer.displayName} (Farmer)`,
        });
      }
      if (order.buyer && (!relevantJob || ['direct', 'lastMile'].includes(relevantJob.legType))) {
        list.push({
          recipientId: order.buyer.id,
          recipientName: order.buyer.displayName,
          recipientRole: order.buyer.role,
          contextKey: ctxKey,
          label: `${order.buyer.displayName} (${agpRoleLabel(order.buyer.role)})`,
        });
      }
    }

    return list;
  }, [order, actorUser]);

  const activeTarget = targets[selectedTargetIdx] || targets[0] || null;

  async function handleSubmit(payload) {
    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);
    try {
      await onSubmitReview(payload);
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
      title="Rate Transaction Participants"
      subtitle={`Verified completed order ${order?.id || ''} • 1–5 stars`}
      maxWidth="max-w-lg"
    >
      {targets.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-muted">
          No eligible rating counterparts found for this order.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {targets.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {targets.map((t, idx) => (
                <button
                  key={`${t.recipientId}-${t.contextKey}`}
                  type="button"
                  onClick={() => {
                    setSelectedTargetIdx(idx);
                    setError('');
                    setSuccessMsg('');
                  }}
                  className={`min-h-[44px] px-3.5 rounded-md font-label text-label-md border ${
                    idx === selectedTargetIdx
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
