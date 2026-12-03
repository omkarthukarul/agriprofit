import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpStatusBadge } from '../../components/AgpStatusBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateRequirement,
  agpGetOrders,
  agpGetRequirements,
} from '../../services/agpPlatformService.js';
import { agpFormatDate, agpFormatKg, agpFormatMoney } from '../../utils/agpFormatters.js';

export function AgpGovernmentProcurementPage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [requirements, setRequirements] = useState([]);
  const [orders, setOrders] = useState([]);

  const [cropName, setCropName] = useState('');
  const [quantityKg, setQuantityKg] = useState('2500');
  const [district, setDistrict] = useState(user?.district || 'Nashik');
  const [deadline, setDeadline] = useState('2026-12-20');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadProcurement = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [reqRes, ordersRes] = await Promise.all([
        agpGetRequirements({ isDemoSession }),
        agpGetOrders({}, { isDemoSession, actorUser: user }),
      ]);
      setRequirements(reqRes.data || []);
      setOrders(ordersRes.data || []);
      setDataSource(reqRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadProcurement();
  }, [loadProcurement]);

  async function handlePublishRequirement(event) {
    event.preventDefault();
    setFormError('');
    const qty = Number(quantityKg);
    if (!Number.isInteger(qty) || qty <= 0) {
      setFormError('Target quantity must be a positive whole number in kg.');
      return;
    }
    setIsSaving(true);
    try {
      await agpCreateRequirement(
        {
          cropName: cropName.trim(),
          quantityKg: qty,
          district: district.trim(),
          deadline,
        },
        { isDemoSession, actorUser: user },
      );
      setCropName('');
      await loadProcurement();
    } catch (err) {
      setFormError(err?.message || 'Unable to publish procurement requirement.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Government Procurement")}
      pageSubtitle={t("Publish public requirements and track institutional bulk orders")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <Link
          to="/app/marketplace"
          className="min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center"
        >
          {t("Order from Marketplace")}
        </Link>
      }
    >
      {/* Publish Requirement Form */}
      <form
        onSubmit={handlePublishRequirement}
        className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4"
      >
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">
            {t("Publish Procurement Requirement")}
          </h2>
          <p className="font-body text-body-md text-on-surface-muted">
            {t("Separate from normal marketplace orders; signals district demand to registered farmers.")}
          </p>
        </div>

        {formError ? (
          <div role="alert" className="p-3 rounded-md bg-error-container text-on-error-container text-body-md">
            {formError}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">{t("Crop Name *")}</span>
            <input
              type="text"
              required
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder={t("e.g. Red Onion")}
              className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">{t("Quantity (kg) *")}</span>
            <input
              type="number"
              required
              min="1"
              step="1"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md agp-tabular"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">{t("District *")}</span>
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">{t("Deadline *")}</span>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[44px] px-5 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container inline-flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{isSaving ? t("Publishing...") : t("Publish Requirement")}</span>
          </button>
        </div>
      </form>

      <AgpDataState status={status} error={error} onRetry={loadProcurement}>
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
            <h3 className="font-title text-title-lg text-on-surface">
              {t("Open Requirements (")}{requirements.length})
            </h3>
            {requirements.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-muted">{t("No requirements yet.")}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {requirements.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-md bg-surface border border-outline flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-mono text-mono-sm text-on-surface-muted block">
                        {req.id}
                      </span>
                      <span className="font-title text-title-md text-on-surface">
                        {req.cropName} — {agpFormatKg(req.quantityKg)}
                      </span>
                      <span className="font-body text-label-sm text-on-surface-muted block">
                        {req.district}{" " + t("• Due") + " "}{agpFormatDate(req.deadline)}
                      </span>
                    </div>
                    <AgpStatusBadge status={req.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-lg text-on-surface">
                {t("Procurement Expenditure Ledger")}
              </h3>
              <Link to="/app/orders" className="font-label text-label-md text-secondary hover:underline">
                {t("Full orders →")}
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-muted">
                {t("No government bulk orders placed yet.")}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-md bg-surface border border-outline flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-mono text-mono-sm text-on-surface-muted block">
                        {ord.id}
                      </span>
                      <span className="font-title text-title-md text-on-surface">
                        {agpFormatKg(ord.quantityKg)} {ord.cropName}
                      </span>
                    </div>
                    <div className="text-right">
                      <AgpStatusBadge status={ord.status} />
                      <span className="font-label text-label-lg text-primary block mt-1 agp-tabular">
                        {agpFormatMoney(ord.totalPaise)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </AgpDataState>
    </AgpAppShell>
  );
}
