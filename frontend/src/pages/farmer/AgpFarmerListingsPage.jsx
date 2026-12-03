import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpListingCard } from '../../components/AgpListingCard.jsx';
import { AgpCreateListingModal } from '../../components/AgpCreateListingModal.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpCreateListing,
  agpGetListings,
  agpUpdateListing,
} from '../../services/agpPlatformService.js';

export function AgpFarmerListingsPage() {
  const { t } = useAgpTranslation();
  const navigate = useNavigate();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [listings, setListings] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadListings = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await agpGetListings({ mine: 'true' }, { isDemoSession });
      setListings(res.data || []);
      setDataSource(res.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [user?.id, isDemoSession, setDataSource]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  async function handleCreateListing(payload) {
    await agpCreateListing(payload, { isDemoSession, actorUser: user });
    await loadListings();
  }

  async function handleToggleListingStatus(listing) {
    const nextStatus = listing.status === 'active' ? 'closed' : 'active';
    await agpUpdateListing(listing.id, { status: nextStatus }, { isDemoSession });
    await loadListings();
  }

  const filtered = listings.filter((l) =>
    filterStatus === 'all' ? true : l.status === filterStatus,
  );

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("My Crop Listings")}
      pageSubtitle={t("Create and manage bulk farm produce lots")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container inline-flex items-center gap-2"
        >
          <PlusCircle className="w-5 h-5" aria-hidden="true" />
          <span>{t("Create Listing")}</span>
        </button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {['all', 'active', 'closed'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterStatus(tab)}
            className={`min-h-[44px] px-4 rounded-full font-label text-label-md capitalize ${
              filterStatus === tab
                ? 'bg-primary text-on-primary'
                : 'bg-surface-card border border-outline text-on-surface hover:bg-surface-subtle'
            }`}
          >
            {tab === 'all' ? t("All Lots ({arg0})", { arg0: listings.length }) : tab}
          </button>
        ))}
      </div>

      <AgpDataState
        status={status === 'success' && filtered.length === 0 ? 'empty' : status}
        error={error}
        onRetry={loadListings}
        emptyTitle={t("No listings match this filter")}
        emptyDescription={t("Publish a new crop batch to make it visible on the B2B/B2G marketplace.")}
        emptyAction={
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="min-h-[44px] px-4 rounded-md bg-accent text-on-accent font-label text-label-lg"
          >
            {t("Create Crop Listing")}
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((listing) => (
            <div key={listing.id} className="flex flex-col gap-2">
              <AgpListingCard
                listing={listing}
                onOptimize={(l) => navigate(`/app/farmer/profit?listingId=${l.id}`)}
              />
              <button
                type="button"
                onClick={() => handleToggleListingStatus(listing)}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card hover:bg-surface-subtle font-label text-label-md text-on-surface"
              >
                {listing.status === 'active' ? t("Close Listing") : t("Reopen Listing")}
              </button>
            </div>
          ))}
        </div>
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
