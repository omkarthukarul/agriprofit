import { useCallback, useEffect, useState } from 'react';
import { LogOut, Package, ReceiptText, RefreshCw, Users } from 'lucide-react';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import { AgpLanguageSelect, useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { agpApiRequest } from '../../services/agpApiRequest.js';
import { agpFormatDate, agpFormatKg, agpFormatMoney, agpRoleLabel } from '../../utils/agpFormatters.js';

const actionClass = 'min-h-[44px] inline-flex items-center gap-2 rounded-md border border-outline bg-surface-card px-3 text-sm font-semibold disabled:opacity-50';

export default function AgpOperationsPage() {
  const { user, logout } = useAgpAuth();
  const { t, language } = useAgpTranslation();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(async (signal) => {
    setState(previous => ({ ...previous, status: 'loading', error: null }));
    try {
      const data = await agpApiRequest('/operations/overview', { signal });
      if (!signal?.aborted) setState({ status: 'success', data, error: null });
    } catch (error) {
      if (!signal?.aborted) setState({ status: 'error', data: null, error });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const data = state.data;
  const number = value => new Intl.NumberFormat(language + '-IN').format(value);

  return (
    <main className="min-h-screen bg-surface p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-label text-label-md text-primary">AgriProfit</p>
            <h1 className="font-headline text-headline-lg text-on-surface">{t('Operations dashboard')}</h1>
            <p className="text-body-md text-on-surface-muted">{user.displayName}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <AgpLanguageSelect />
            <button type="button" className={actionClass} onClick={() => load()} disabled={state.status === 'loading'}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t('Refresh')}
            </button>
            <button type="button" className={actionClass} onClick={logout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t('Sign out')}
            </button>
          </div>
        </header>

        <AgpDataState status={state.status} error={state.error} onRetry={() => load()}>
          {data ? (
            <div className="space-y-6">
              <section aria-label={t('Marketplace overview')} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  ['Registered accounts', data.accounts, Users],
                  ['Open listings', data.listings, Package],
                  ['Open orders', data.openOrders, ReceiptText],
                  ['Completed orders', data.completedOrders, ReceiptText],
                ].map(([label, value, Icon]) => (
                  <div key={label} className="min-w-0 rounded-lg border border-outline bg-surface-card p-4">
                    <Icon className="mb-2 h-5 w-5 text-primary" aria-hidden="true" />
                    <p className="text-label-md text-on-surface-muted">{t(label)}</p>
                    <p className="font-headline text-headline-md">{number(value)}</p>
                  </div>
                ))}
              </section>
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="min-w-0 rounded-lg border border-outline bg-surface-card p-4">
                  <h2 className="mb-3 font-title text-title-lg">{t('Accounts by role')}</h2>
                  <dl className="divide-y divide-outline">
                    {Object.entries(data.roleCounts).map(([role, count]) => (
                      <div key={role} className="flex justify-between gap-3 py-2">
                        <dt>{t(agpRoleLabel(role))}</dt><dd className="font-semibold">{number(count)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
                <section className="min-w-0 rounded-lg border border-outline bg-surface-card p-4">
                  <h2 className="mb-3 font-title text-title-lg">{t('Orders by status')}</h2>
                  <dl className="divide-y divide-outline">
                    {Object.entries(data.orderCounts).map(([status, count]) => (
                      <div key={status} className="flex justify-between gap-3 py-2">
                        <dt><AgpStatusBadge status={status} /></dt><dd className="font-semibold">{number(count)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="min-w-0 rounded-lg border border-outline bg-surface-card p-4">
                  <h2 className="mb-3 font-title text-title-lg">{t('Recent accounts')}</h2>
                  {data.recentAccounts.length === 0 ? <p>{t('No accounts yet.')}</p> : (
                    <ul className="divide-y divide-outline">
                      {data.recentAccounts.map(account => (
                        <li key={account.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <div className="min-w-0">
                            <p className="break-words font-semibold">{account.displayName}</p>
                            <p className="text-sm text-on-surface-muted">{t(agpRoleLabel(account.role))}</p>
                          </div>
                          <time className="text-sm" dateTime={account.createdAt}>{agpFormatDate(account.createdAt)}</time>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="min-w-0 rounded-lg border border-outline bg-surface-card p-4">
                  <h2 className="mb-3 font-title text-title-lg">{t('Recent orders')}</h2>
                  {data.recentOrders.length === 0 ? <p>{t('No orders yet.')}</p> : (
                    <ul className="divide-y divide-outline">
                      {data.recentOrders.map(order => (
                        <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <div className="min-w-0">
                            <p className="break-words font-semibold">{order.cropName}</p>
                            <p className="text-sm text-on-surface-muted">{agpFormatKg(order.quantityKg)} · {agpFormatMoney(order.grossPaise)}</p>
                          </div>
                          <AgpStatusBadge status={order.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          ) : null}
        </AgpDataState>
      </div>
    </main>
  );
}
