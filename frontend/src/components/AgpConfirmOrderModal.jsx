import { useEffect, useState } from 'react';
import { AgpModal } from './AgpModal.jsx';
import { AgpDataState } from './AgpDataState.jsx';
import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { agpGetOrderRouteOptions } from '../services/agpPlatformService.js';
import { agpFormatKg, agpFormatMoney } from '../utils/agpFormatters.js';

export function AgpConfirmOrderModal({ order, isDemoSession, onClose, onConfirm }) {
  const { t } = useAgpTranslation();
  const [state, setState] = useState({ status: 'loading', quote: null });
  const [selectedId, setSelectedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    agpGetOrderRouteOptions(order.id, { isDemoSession }).then(({ data }) => {
      if (!active) return;
      setState({ status: 'success', quote: data });
      setSelectedId(data.recommendedOptionId);
    }).catch(error => {
      if (active) setState({ status: 'error', error, quote: null });
    });
    return () => { active = false; };
  }, [order.id, isDemoSession, attempt]);

  async function submit(event) {
    event.preventDefault();
    if (!selectedId || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await onConfirm(selectedId);
    } catch (error) {
      setSubmitError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <AgpModal isOpen onClose={() => { if (!submitting) onClose(); }}
      title={t('Choose a delivery route')}
      subtitle={`${order.cropName} · ${agpFormatKg(order.quantityKg)}`}>
      <AgpDataState status={state.status} error={state.error}
        onRetry={() => { setState({ status: 'loading', quote: null }); setAttempt(value => value + 1); }}>
        <form onSubmit={submit} className="space-y-4">
          <fieldset className="space-y-2" disabled={submitting}>
            <legend className="font-semibold">{t('Estimated routes for this order')}</legend>
            {state.quote?.options.map(option => (
              <label key={option.id} className="flex min-h-[44px] items-start gap-3 rounded-md border border-outline p-3">
                <input type="radio" name="delivery-route" value={option.id} checked={selectedId === option.id}
                  onChange={() => setSelectedId(option.id)} disabled={!option.feasible} className="mt-1" />
                <span className="min-w-0">
                  <span className="block break-words">{option.label}</span>
                  <span className="text-sm text-on-surface-muted">
                    {option.feasible ? t('Estimated net: {amount}', { amount: agpFormatMoney(option.netPaise) }) : t(option.reason)}
                    {option.id === state.quote.recommendedOptionId ? ` · ${t('Recommended')}` : ''}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {submitError ? <p role="alert" className="text-error">{t(submitError)}</p> : null}
          <button type="submit" disabled={!selectedId || submitting}
            className="min-h-[44px] rounded-md bg-accent px-4 font-semibold text-on-accent disabled:opacity-50">
            {submitting ? t('Please wait...') : t('Confirm & Dispatch')}
          </button>
        </form>
      </AgpDataState>
    </AgpModal>
  );
}
