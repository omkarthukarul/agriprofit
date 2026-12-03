import { AgpPublicText } from '../../i18n/AgpPublicText.jsx';
import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpDataState } from '../../components/AgpDataState.jsx';
import { AgpProfileCard } from '../../components/AgpProfileCard.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import {
  agpGetProfileReviews,
  agpGetPublicProfile,
} from '../../services/agpPlatformService.js';
import { agpFormatDate } from '../../utils/agpFormatters.js';

export function AgpPublicProfilePage() {
  const { t } = useAgpTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isDemoSession, logout, dataSource, setDataSource } = useAgpAuth();

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);

  const loadPublicProfile = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [profRes, revRes] = await Promise.all([
        agpGetPublicProfile(id, { isDemoSession }),
        agpGetProfileReviews(id, { isDemoSession }),
      ]);
      setProfile(profRes.data);
      setReviews(revRes.data || []);
      setDataSource(profRes.dataSource || 'live');
      setStatus('success');
    } catch (err) {
      setError(err);
      setStatus('error');
    }
  }, [id, isDemoSession, setDataSource]);

  useEffect(() => {
    loadPublicProfile();
  }, [loadPublicProfile]);

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("Public Profile")}
      pageSubtitle={t("Verified platform reputation & non-sensitive details")}
      dataSource={dataSource}
      onLogout={logout}
      headerAction={
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="min-h-[44px] px-4 rounded-md border border-outline bg-surface-card hover:bg-surface-subtle font-label text-label-md inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t("Back")}</span>
        </button>
      }
    >
      <AgpDataState status={status} error={error} onRetry={loadPublicProfile}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <AgpProfileCard profile={profile} />
          </div>

          <section className="lg:col-span-7 bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-4">
            <h2 className="font-title text-title-lg text-on-surface">
              {t("Verified Transaction Reviews (")}{reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-muted">
                {t("No verified reviews have been recorded for this participant yet.")}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-4 rounded-md bg-surface border border-outline flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-lg text-on-surface">
                        {rev.reviewerName || t("Verified Participant")}
                      </span>
                      <span className="inline-flex items-center gap-1 font-label text-label-md text-primary agp-tabular">
                        <Star className="w-4 h-4 fill-accent text-accent" aria-hidden="true" />
                        {rev.stars} / 5
                      </span>
                    </div>
                    {rev.comment ? (
                      <p className="font-body text-body-md text-on-surface-muted"><AgpPublicText text={rev.comment} /></p>
                    ) : null}
                    <span className="font-body text-label-sm text-on-surface-muted">
                      {t("Order") + " "}{rev.orderId} • {agpFormatDate(rev.createdAt)}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </AgpDataState>
    </AgpAppShell>
  );
}
