import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpListingCard } from '../../components/AgpListingCard.jsx';
import { AgpModal } from '../../components/AgpModal.jsx';
import { AgpSourceBadge } from '../../components/AgpSourceBadge.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateOrder,
  agpCreateSample,
  agpGetListings,
  agpGetSamples,
  agpRunRouteOptimizer,
} from '../../services/agpPlatformService.js';
import {
  agpFormatKg,
  agpFormatMoney,
  agpGetCropImageUrl,
} from '../../utils/agpFormatters.js';

const AGP_CATEGORIES = [
  { value: 'all', label: 'All Crops' },
  { value: 'vegetables', label: 'Vegetables' },
  { value: 'fruits', label: 'Fruits' },
  { value: 'grains', label: 'Grains' },
  { value: 'pulses', label: 'Pulses' },
  { value: 'oilseeds', label: 'Oilseeds' },
  { value: 'spices', label: 'Spices' },
  { value: 'other', label: 'Other' },
];

export function AgpMarketplacePage() {
  const navigate = useNavigate();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [listings, setListings] = useState([]);
  const [samples, setSamples] = useState([]);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState('all');
  const [minQtyFilter, setMinQtyFilter] = useState('0');
  const [minRatingFilter, setMinRatingFilter] = useState('0');

  // Modals
  const [detailListing, setDetailListing] = useState(null);
  const [routePreview, setRoutePreview] = useState(null);
  const [orderListing, setOrderListing] = useState(null);
  const [sampleListing, setSampleListing] = useState(null);

  // Order modal state
  const [orderQty, setOrderQty] = useState('500');
  const [destLabel, setDestLabel] = useState(user?.profile?.receivingAddress || '');
  const [destDistrict, setDestDistrict] = useState(user?.district || 'Pune');
  const [destState, setDestState] = useState(user?.state || 'Maharashtra');
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [orderError, setOrderError] = useState('');
  const [isOrdering, setIsOrdering] = useState(false);

  // Sample modal state
  const [sampleNote, setSampleNote] = useState('');
  const [sampleError, setSampleError] = useState('');
  const [isSendingSample, setIsSendingSample] = useState(false);

  const loadMarketplace = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [listingsRes, samplesRes] = await Promise.all([
        agpGetListings({}, { isDemoSession }),
        agpGetSamples({ isDemoSession, actorUser: user }),
      ]);
      setListings(listingsRes.data || []);
      setSamples(samplesRes.data || []);
      setDataSource(listingsRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [isDemoSession, user, setDataSource]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const districts = useMemo(() => {
    const set = new Set(listings.map((l) => l.district).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return listings.filter((item) => {
      if (item.status !== 'active') return false;
      if (selectedCategory !== 'all' && String(item.category).toLowerCase() !== selectedCategory) return false;
      if (districtFilter !== 'All' && item.district !== districtFilter) return false;
      if (priceFilter === 'under30' && item.pricePerKgPaise > 3000) return false;
      if (priceFilter === '30to100' && (item.pricePerKgPaise < 3000 || item.pricePerKgPaise > 10000)) {
        return false;
      }
      if (priceFilter === 'over100' && item.pricePerKgPaise <= 10000) return false;
      if (Number(minQtyFilter) > 0 && item.availableKg < Number(minQtyFilter)) return false;
      if (
        Number(minRatingFilter) > 0 &&
        (item.farmer?.ratingAverage ?? 0) < Number(minRatingFilter)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.cropName} ${item.district} ${item.batchCode} ${item.farmer?.displayName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    listings,
    searchTerm,
    selectedCategory,
    districtFilter,
    priceFilter,
    minQtyFilter,
    minRatingFilter,
  ]);

  async function handleOpenDetails(listing) {
    setDetailListing(listing);
    setRoutePreview(null);
    try {
      const res = await agpRunRouteOptimizer(
        {
          listingId: listing.id,
          quantityKg: Math.min(1000, listing.availableKg || 1000),
          destination: {
            label: user?.profile?.receivingAddress || `${user?.district || 'Pune'} Market`,
            district: user?.district || 'Pune',
            state: user?.state || 'Maharashtra',
          },
        },
        { isDemoSession },
      );
      setRoutePreview(res.data);
    } catch {
      setRoutePreview(null);
    }
  }

  function handleOpenOrderModal(listing) {
    setOrderListing(listing);
    setOrderQty(String(Math.min(500, listing.availableKg || 500)));
    setDestLabel(user?.profile?.receivingAddress || '');
    setDestDistrict(user?.district || 'Pune');
    setDestState(user?.state || 'Maharashtra');
    const approvedSample = samples.find(
      (s) => s.listingId === listing.id && s.status === 'approved',
    );
    setSelectedSampleId(approvedSample?.id || '');
    setOrderError('');
  }

  async function handleSubmitOrder(event) {
    event.preventDefault();
    if (!orderListing) return;
    setOrderError('');

    const qty = Number(orderQty);
    if (!Number.isInteger(qty) || qty <= 0) {
      setOrderError('Order quantity must be a positive integer in kg.');
      return;
    }
    if (qty > orderListing.availableKg) {
      setOrderError(`Requested ${agpFormatKg(qty)} exceeds available stock (${agpFormatKg(orderListing.availableKg)}).`);
      return;
    }
    if (!destLabel.trim()) {
      setOrderError('Receiving address is required before placing a bulk order.');
      return;
    }

    setIsOrdering(true);
    try {
      const payload = {
        listingId: orderListing.id,
        quantityKg: qty,
        destination: {
          label: destLabel.trim(),
          district: destDistrict.trim(),
          state: destState.trim(),
        },
      };
      if (selectedSampleId) {
        payload.sampleId = selectedSampleId;
      }
      const res = await agpCreateOrder(payload, { isDemoSession, actorUser: user });
      setOrderListing(null);
      setFeedbackBanner(
        `Bulk order ${res.data.id} placed for ${agpFormatKg(qty)} ${orderListing.cropName} (${agpFormatMoney(res.data.totalPaise)}).`,
      );
      await loadMarketplace();
    } catch (err) {
      setOrderError(err?.message || 'Unable to place bulk order.');
    } finally {
      setIsOrdering(false);
    }
  }

  async function handleSubmitSample(event) {
    event.preventDefault();
    if (!sampleListing) return;
    setSampleError('');
    setIsSendingSample(true);
    try {
      const res = await agpCreateSample(
        { listingId: sampleListing.id, note: sampleNote.trim() || undefined },
        { isDemoSession, actorUser: user },
      );
      setSampleListing(null);
      setSampleNote('');
      setFeedbackBanner(`Batch-linked sample request ${res.data.id} sent for ${sampleListing.batchCode}.`);
      await loadMarketplace();
    } catch (err) {
      setSampleError(err?.message || 'Failed to request sample.');
    } finally {
      setIsSendingSample(false);
    }
  }

  const canPlaceOrders = user?.role === 'wholesaler' || user?.role === 'government';

  return (
    <AgpAppShell
      user={user}
      pageTitle="B2B Produce Marketplace"
      pageSubtitle="Verified wholesale & institutional procurement lots"
      dataSource={dataSource}
      onLogout={logout}
    >
      {feedbackBanner ? (
        <div
          role="status"
          className="p-4 rounded-lg bg-success-container text-on-success-container font-label text-label-md flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            {feedbackBanner}
          </span>
          <Link to="/app/orders" className="underline font-label text-label-md">
            View Orders →
          </Link>
        </div>
      ) : null}

      {/* Search + Filters */}
      <section className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-5 relative flex items-center">
            <Search
              className="w-5 h-5 text-on-surface-muted absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search crops, districts, batch codes, farmers..."
              className="min-h-[44px] w-full rounded-md border border-outline bg-surface pl-11 pr-4 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              aria-label="Filter by district"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline bg-surface px-3 text-label-md text-on-surface"
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Districts' : d}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by price"
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline bg-surface px-3 text-label-md text-on-surface"
            >
              <option value="all">Any Price / kg</option>
              <option value="under30">Under ₹30 / kg</option>
              <option value="30to100">₹30 – ₹100 / kg</option>
              <option value="over100">Above ₹100 / kg</option>
            </select>

            <select
              aria-label="Filter by minimum stock"
              value={minQtyFilter}
              onChange={(e) => setMinQtyFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline bg-surface px-3 text-label-md text-on-surface"
            >
              <option value="0">Any Quantity</option>
              <option value="500">Min 500 kg</option>
              <option value="1000">Min 1,000 kg</option>
              <option value="2500">Min 2,500 kg</option>
            </select>

            <select
              aria-label="Filter by farmer rating"
              value={minRatingFilter}
              onChange={(e) => setMinRatingFilter(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline bg-surface px-3 text-label-md text-on-surface"
            >
              <option value="0">Any Rating</option>
              <option value="4">Rating 4.0+</option>
              <option value="4.5">Rating 4.5+</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {AGP_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(cat.value)}
              className={`shrink-0 min-h-[44px] px-4 rounded-full font-label text-label-md transition-colors duration-state-change ${
                selectedCategory === cat.value
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-outline text-on-surface hover:bg-surface-subtle'
              }`}
            >
              {cat.value === 'all'
                ? `${cat.label} (${listings.filter((l) => l.status === 'active').length})`
                : cat.label}
            </button>
          ))}
        </div>
      </section>

      <AgpDataState
        status={status === 'success' && filteredListings.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadMarketplace}
        emptyTitle="No matching produce lots"
        emptyDescription="Try clearing category or price filters to view all active farmer listings."
      >
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredListings.map((listing) => (
            <AgpListingCard
              key={listing.id}
              listing={listing}
              onView={handleOpenDetails}
              onOrder={canPlaceOrders ? handleOpenOrderModal : undefined}
              onSample={canPlaceOrders ? (l) => { setSampleListing(l); setSampleError(''); } : undefined}
              onViewFarmer={(farmer) => navigate(`/app/profiles/${farmer.id}`)}
            />
          ))}
        </section>
      </AgpDataState>

      {/* Product Details + Route Preview Modal */}
      <AgpModal
        isOpen={Boolean(detailListing)}
        onClose={() => setDetailListing(null)}
        title={detailListing?.cropName || 'Produce Details'}
        subtitle={detailListing ? `${detailListing.batchCode} • ${detailListing.district}, ${detailListing.state}` : ''}
      >
        {detailListing ? (
          <div className="flex flex-col gap-4">
            <img
              src={agpGetCropImageUrl(
                detailListing.cropName,
                detailListing.category,
                detailListing.imageUrl,
              )}
              alt={detailListing.cropName}
              className="w-full h-48 rounded-md object-cover border border-outline"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-md bg-surface border border-outline">
              <div>
                <span className="text-label-sm text-on-surface-muted block">Price / kg</span>
                <span className="font-headline text-title-lg text-primary agp-tabular">
                  {agpFormatMoney(detailListing.pricePerKgPaise)}
                </span>
              </div>
              <div>
                <span className="text-label-sm text-on-surface-muted block">Available Stock</span>
                <span className="font-title text-title-md agp-tabular">
                  {agpFormatKg(detailListing.availableKg)}
                </span>
              </div>
              <div>
                <span className="text-label-sm text-on-surface-muted block">Quality Grade</span>
                <span className="font-label text-label-md">{detailListing.qualityGrade}</span>
              </div>
            </div>

            {routePreview ? (
              <div className="p-4 rounded-md bg-surface border border-outline flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-on-surface">
                    Estimated Logistics Routes (1,000 kg ref)
                  </span>
                  <AgpSourceBadge isSimulated source="Route Preview" />
                </div>
                {routePreview.options?.slice(0, 2).map((opt) => (
                  <div key={opt.id} className="flex justify-between text-body-md">
                    <span>{opt.label}</span>
                    <span className="font-label agp-tabular">
                      {agpFormatMoney(opt.totalCostPaise)} logistics
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {canPlaceOrders ? (
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailListing;
                    setDetailListing(null);
                    handleOpenOrderModal(target);
                  }}
                  className="flex-1 min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg"
                >
                  Place Bulk Order
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailListing;
                    setDetailListing(null);
                    setSampleListing(target);
                  }}
                  className="min-h-[44px] px-4 rounded-md border border-outline font-label text-label-lg"
                >
                  Request Sample
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </AgpModal>

      {/* Place Bulk Order Modal */}
      <AgpModal
        isOpen={Boolean(orderListing)}
        onClose={() => setOrderListing(null)}
        title="Place Bulk B2B/B2G Order"
        subtitle={
          orderListing
            ? `${orderListing.cropName} (${orderListing.batchCode}) • Max ${agpFormatKg(orderListing.availableKg)}`
            : ''
        }
      >
        {orderListing ? (
          <form onSubmit={handleSubmitOrder} className="flex flex-col gap-4">
            {!user?.profile?.receivingAddress ? (
              <div className="p-3 rounded-md bg-warning-container text-on-warning-container text-body-md flex items-start gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Your profile does not have a default receiving address saved yet. Enter a delivery
                  destination below or{' '}
                  <Link to="/app/profile" className="underline font-label">
                    save it in Profile
                  </Link>
                  .
                </span>
              </div>
            ) : null}

            {orderError ? (
              <div role="alert" className="p-3 rounded-md bg-error-container text-on-error-container text-body-md">
                {orderError}
              </div>
            ) : null}

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Order Quantity (integer kg) *
              </span>
              <input
                type="number"
                required
                min="1"
                max={orderListing.availableKg}
                step="1"
                value={orderQty}
                onChange={(e) => setOrderQty(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline px-3.5 py-2 text-body-md agp-tabular"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="sm:col-span-2 flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Receiving Warehouse / Yard Label *
                </span>
                <input
                  type="text"
                  required
                  value={destLabel}
                  onChange={(e) => setDestLabel(e.target.value)}
                  placeholder="Market Yard, Gultekdi, Pune"
                  className="min-h-[44px] rounded-md border border-outline px-3.5 py-2 text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">District *</span>
                <input
                  type="text"
                  required
                  value={destDistrict}
                  onChange={(e) => setDestDistrict(e.target.value)}
                  className="min-h-[44px] rounded-md border border-outline px-3.5 py-2 text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">State *</span>
                <input
                  type="text"
                  required
                  value={destState}
                  onChange={(e) => setDestState(e.target.value)}
                  className="min-h-[44px] rounded-md border border-outline px-3.5 py-2 text-body-md"
                />
              </label>
            </div>

            {samples.some((s) => s.listingId === orderListing.id && s.status === 'approved') ? (
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Link Approved Physical Sample (Optional)
                </span>
                <select
                  value={selectedSampleId}
                  onChange={(e) => setSelectedSampleId(e.target.value)}
                  className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md bg-surface-card"
                >
                  <option value="">None</option>
                  {samples
                    .filter((s) => s.listingId === orderListing.id && s.status === 'approved')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} ({s.batchCode}) — Approved
                      </option>
                    ))}
                </select>
              </label>
            ) : null}

            <div className="p-4 rounded-md bg-surface border border-outline flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">
                Estimated Order Subtotal (Demo Settlement)
              </span>
              <span className="font-headline text-headline-md text-primary agp-tabular">
                {agpFormatMoney(
                  Math.max(0, Math.round(Number(orderQty) || 0)) * orderListing.pricePerKgPaise,
                )}
              </span>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOrderListing(null)}
                className="min-h-[44px] px-5 rounded-md border border-outline font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isOrdering}
                className="min-h-[44px] px-5 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50"
              >
                {isOrdering ? 'Placing Order...' : 'Confirm Bulk Order'}
              </button>
            </div>
          </form>
        ) : null}
      </AgpModal>

      {/* Request Batch Sample Modal */}
      <AgpModal
        isOpen={Boolean(sampleListing)}
        onClose={() => setSampleListing(null)}
        title="Request Batch-Linked Sample"
        subtitle={
          sampleListing
            ? `${sampleListing.cropName} • Batch ${sampleListing.batchCode} (no automatic bulk order)`
            : ''
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmitSample} className="flex flex-col gap-4">
          {sampleError ? (
            <div role="alert" className="p-3 rounded-md bg-error-container text-on-error-container text-body-md">
              {sampleError}
            </div>
          ) : null}
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">
              Inspection Note for Farmer (optional)
            </span>
            <textarea
              rows={3}
              value={sampleNote}
              onChange={(e) => setSampleNote(e.target.value)}
              placeholder="e.g. Requesting 5 kg quality sample for moisture & bulb sizing check."
              className="rounded-md border border-outline px-3.5 py-2 text-body-md"
            />
          </label>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSampleListing(null)}
              className="min-h-[44px] px-4 rounded-md border border-outline font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSendingSample}
              className="min-h-[44px] px-5 rounded-md bg-primary text-on-primary font-label text-label-lg"
            >
              {isSendingSample ? 'Sending...' : 'Send Sample Request'}
            </button>
          </div>
        </form>
      </AgpModal>
    </AgpAppShell>
  );
}
