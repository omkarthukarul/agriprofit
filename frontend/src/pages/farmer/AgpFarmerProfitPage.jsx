import { AgpPublicText } from '../../i18n/AgpPublicText.jsx';
import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calculator } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpProfitComparison } from '../../components/AgpProfitComparison.jsx';
import { AgpSourceBadge } from '../../components/AgpSourceBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetListings,
  agpGetMandiPrices,
  agpRunProfitOptimizer,
  agpRunRouteOptimizer,
} from '../../services/agpPlatformService.js';
import {
  agpFormatDate,
  agpFormatKg,
  agpFormatMoney,
  agpGetCropImageUrl,
} from '../../utils/agpFormatters.js';

export function AgpFarmerProfitPage() {
  const { t } = useAgpTranslation();
  const [searchParams] = useSearchParams();
  const initialListingId = searchParams.get('listingId');
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [listings, setListings] = useState([]);
  const [mandiPrices, setMandiPrices] = useState([]);

  const [selectedListingId, setSelectedListingId] = useState(initialListingId || '');
  const [quantityKg, setQuantityKg] = useState('1000');
  const [destinationDistrict, setDestinationDistrict] = useState('');

  const [optResult, setOptResult] = useState(null);
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const runCalculation = useCallback(
    async (listingId, qty, dest) => {
      if (!listingId) return;
      setIsCalculating(true);
      setError(null);
      setOptResult(null);
      try {
        const res = dest
          ? await agpRunRouteOptimizer(
              {
                listingId,
                quantityKg: Number(qty) || 1000,
                destination: { district: dest, state: 'Maharashtra', label: `${dest} Market` },
              },
              { isDemoSession },
            )
          : await agpRunProfitOptimizer(
              { listingId, quantityKg: Number(qty) || 1000 },
              { isDemoSession },
            );
        setOptResult(res.data);
        setSelectedOptionId(res.data?.recommendedOptionId || null);
        if (res.dataSource === 'demo-mock') {
          setDataSource('demo-mock');
        }
      } catch (err) {
        setError(err);
      } finally {
        setIsCalculating(false);
      }
    },
    [isDemoSession, setDataSource],
  );

  const loadInitial = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [listingsRes, mandiRes] = await Promise.all([
        agpGetListings({ mine: true, limit: 50 }, { isDemoSession }),
        agpGetMandiPrices({}, { isDemoSession }),
      ]);
      const list = listingsRes.data || [];
      setListings(list);
      setMandiPrices(mandiRes.data || []);
      setDataSource(listingsRes.dataSource || 'live');

      const chosen =
        list.find((l) => l.id === initialListingId) ||
        list[0];
      if (chosen) {
        setSelectedListingId(chosen.id);
        await runCalculation(chosen.id, 1000, '');
      }
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [initialListingId, isDemoSession, runCalculation, setDataSource]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const activeListing = listings.find((l) => l.id === selectedListingId) || listings[0];

  async function handleRecalculate(event) {
    event.preventDefault();
    await runCalculation(selectedListingId, quantityKg, destinationDistrict);
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Farmer Profit Optimizer")}
      pageSubtitle={t("Compare direct mandi vs hub-consolidated net proceeds")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={<AgpSourceBadge source={t("Logistics cost estimate")} isSimulated />}
    >
      <AgpDataState status={status} error={error} onRetry={loadInitial}>
        {/* Lot Selector & Parameters Bar */}
        <form
          onSubmit={handleRecalculate}
          className="bg-surface-card border border-outline rounded-lg p-5 shadow-card grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
        >
          <div className="lg:col-span-5 flex items-center gap-3.5">
            {activeListing ? (
              <img
                src={agpGetCropImageUrl(
                  activeListing.cropName,
                  activeListing.category,
                  activeListing.imageUrl,
                )}
                alt={activeListing.cropName}
                className="w-16 h-16 rounded-md object-cover border border-outline shrink-0"
              />
            ) : null}
            <label className="flex-1 flex flex-col gap-1 min-w-0">
              <span className="font-label text-label-sm text-on-surface-muted uppercase">
                {t("Selected Crop Lot")}
              </span>
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline bg-surface px-3 py-2 font-label text-label-md text-on-surface"
              >
                {listings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.cropName} ({l.batchCode}) — {agpFormatKg(l.availableKg)} @{' '}
                    {agpFormatMoney(l.pricePerKgPaise)}/kg
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="lg:col-span-2 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-muted">{t("Quantity (kg)")}</span>
            <input
              type="number"
              min="1"
              required
              step="1"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline bg-surface px-3 py-2 font-label text-label-lg agp-tabular"
            />
          </label>

          <label className="lg:col-span-3 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-muted">
              {t("Target Destination")}
            </span>
            <select
              value={destinationDistrict}
              onChange={(e) => setDestinationDistrict(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline bg-surface px-3 py-2 font-label text-label-md"
            >
              <option value="">{t("Compare mandi and marketplace prices")}</option>
              <option value="Pune">{t("Pune (APMC Market Yard)")}</option>
              <option value="Mumbai">{t("Mumbai (Vashi Wholesale)")}</option>
              <option value="Nashik">{t("Nashik (Local Mandi)")}</option>
              <option value="Nagpur">{t("Nagpur (Central Hub)")}</option>
            </select>
          </label>

          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={isCalculating || !selectedListingId}
              className="min-h-[44px] w-full rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>{isCalculating ? t("Calculating...") : t("Optimize")}</span>
            </button>
          </div>
        </form>

        {error && status === 'success' ? <p role="alert" className="text-error">{error.message}</p> : null}
        {optResult ? (
          <AgpProfitComparison
            options={optResult.options}
            recommendedOptionId={optResult.recommendedOptionId}
            selectedOptionId={selectedOptionId}
            onSelectOption={(opt) => setSelectedOptionId(opt.id)}
          />
        ) : null}

        {/* Mandi Reference Table (Desktop) / Cards (Mobile) */}
        <section className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-lg text-on-surface">
                {t("Mandi Reference Benchmarks")}
              </h3>
              <p className="font-body text-body-md text-on-surface-muted">
                {t("No sale execution is implied by a quote; final route is verified on order confirm.")}
              </p>
            </div>
            {mandiPrices.some((price) => price.isSimulated) ? <AgpSourceBadge source={t("Demo reference prices")} isSimulated /> : null}
          </div>

          {mandiPrices.length === 0 ? <p className="text-on-surface-muted">{t("No market observations are available.")}</p> : null}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline text-label-md text-on-surface-muted">
                  <th className="py-2.5 pr-4">{t("Crop")}</th>
                  <th className="py-2.5 pr-4">{t("Market")}</th>
                  <th className="py-2.5 pr-4">{t("Location")}</th>
                  <th className="py-2.5 pr-4">{t("Benchmark Price")}</th>
                  <th className="py-2.5 pr-4">{t("Observed")}</th>
                  <th className="py-2.5">{t("Source")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline text-body-md">
                {mandiPrices.map((mp) => (
                  <tr key={mp.id}>
                    <td className="py-3 pr-4 font-label"><AgpPublicText text={mp.cropName} />{mp.variety ? <span className="block text-sm text-on-surface-muted">{mp.variety}</span> : null}</td>
                    <td className="py-3 pr-4">{mp.marketName}</td>
                    <td className="py-3 pr-4 text-on-surface-muted">
                      {mp.district}, {mp.state}
                    </td>
                    <td className="py-3 pr-4 font-label text-primary agp-tabular">
                      {agpFormatMoney(mp.pricePerKgPaise, { decimals: true })} / kg
                    </td>
                    <td className="py-3 pr-4 text-on-surface-muted">{agpFormatDate(mp.observedAt)}</td>
                    <td className="py-3"><AgpSourceBadge source={mp.source} sourceUrl={mp.sourceUrl} isStale={mp.isStale} isSimulated={mp.isSimulated} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden grid grid-cols-1 gap-3">
            {mandiPrices.map((mp) => (
              <div
                key={mp.id}
                className="p-4 rounded-md bg-surface border border-outline flex items-center justify-between gap-3"
              >
                <div>
                  <span className="font-title text-title-md text-on-surface block">
                    <AgpPublicText text={mp.cropName} /> {mp.variety ? <span className="text-sm text-on-surface-muted">· {mp.variety}</span> : null}
                  </span>
                  <span className="font-body text-label-sm text-on-surface-muted">
                    {mp.marketName} • {agpFormatDate(mp.observedAt)}
                    <span className="block mt-1"><AgpSourceBadge source={mp.source} sourceUrl={mp.sourceUrl} isStale={mp.isStale} isSimulated={mp.isSimulated} /></span>
                  </span>
                </div>
                <span className="font-headline text-title-lg text-primary agp-tabular">
                  {agpFormatMoney(mp.pricePerKgPaise, { decimals: true })}/kg
                </span>
              </div>
            ))}
          </div>
        </section>
      </AgpDataState>
    </AgpAppShell>
  );
}
