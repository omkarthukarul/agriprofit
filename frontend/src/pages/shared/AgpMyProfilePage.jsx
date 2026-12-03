import { AgpPublicText } from '../../i18n/AgpPublicText.jsx';
import { useAgpTranslation } from '../../i18n/AgpI18n.jsx';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Star } from 'lucide-react';
import { AgpAppShell } from '../../layouts/AgpAppShell.jsx';
import { AgpProfileCard } from '../../components/AgpProfileCard.jsx';
import { AgpProfileForm } from '../../components/AgpProfileForm.jsx';
import { useAgpAuth } from '../../hooks/useAgpAuth.js';
import { agpGetProfileReviews } from '../../services/agpPlatformService.js';
import { agpFormatDate, agpRoleLabel } from '../../utils/agpFormatters.js';

export function AgpMyProfilePage() {
  const { t } = useAgpTranslation();
  const { user, isDemoSession, logout, dataSource, updateProfile } = useAgpAuth();

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [formErrors, setFormErrors] = useState(null);
  const [reviews, setReviews] = useState([]);

  const loadReviews = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await agpGetProfileReviews(user.id, { isDemoSession });
      setReviews(res.data || []);
    } catch {
      setReviews([]);
    }
  }, [user?.id, isDemoSession]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  async function handleSave(patch) {
    setSaveSuccess('');
    setFormErrors(null);
    setIsSaving(true);
    try {
      await updateProfile(patch);
      setSaveSuccess('Profile updated and persisted.');
    } catch (err) {
      setFormErrors({
        message: err?.message || 'Unable to save profile updates.',
        fields: err?.fields || {},
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AgpAppShell
      user={user}
      pageTitle={t("My Profile & Account")}
      pageSubtitle={t("{arg0} • Private & Public View", { arg0: agpRoleLabel(user?.role) })}
      dataSource={dataSource}
      onLogout={logout}
    >
      {saveSuccess ? (
        <div role="status" className="p-3.5 rounded-md bg-success-container text-on-success-container font-label text-label-md flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <span>{saveSuccess}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div>
            <h2 className="font-title text-title-md text-on-surface-muted mb-2">
              {t("Public Reputation Preview")}
            </h2>
            <AgpProfileCard profile={user} />
          </div>

          <section className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-3">
            <h3 className="font-title text-title-md text-on-surface">
              {t("Private Account Details (Visible only to you)")}
            </h3>
            <div className="flex flex-col gap-2 text-body-md">
              <div className="flex items-center gap-2 text-on-surface">
                <Mail className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                <span>{user?.email}</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface">
                <Phone className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                <span>{user?.phone || t("Phone not added")}</span>
              </div>
              {user?.profile?.receivingAddress ? (
                <div className="flex items-start gap-2 text-on-surface">
                  <MapPin className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t("Receiving Address:") + " "}{user.profile.receivingAddress}</span>
                </div>
              ) : null}
            </div>
          </section>

          <section className="bg-surface-card border border-outline rounded-lg p-5 shadow-card flex flex-col gap-3">
            <h3 className="font-title text-title-md text-on-surface">
              {t("Verified Reviews Received (")}{reviews.length})
            </h3>
            {reviews.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-muted">
                {t("No verified transaction reviews yet.")}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-3 rounded-md bg-surface border border-outline">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-on-surface">
                        {rev.reviewerName || t("Verified Participant")}
                      </span>
                      <span className="inline-flex items-center gap-1 font-label text-label-md text-primary agp-tabular">
                        <Star className="w-3.5 h-3.5 fill-accent text-accent" aria-hidden="true" />
                        {rev.stars} / 5
                      </span>
                    </div>
                    {rev.comment ? (
                      <p className="font-body text-body-md text-on-surface-muted mt-1">
                        <AgpPublicText text={rev.comment} />
                      </p>
                    ) : null}
                    <span className="font-body text-label-sm text-on-surface-muted block mt-1">
                      {agpFormatDate(rev.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="lg:col-span-7">
          <AgpProfileForm
            user={user}
            onSubmit={handleSave}
            isSaving={isSaving}
            errors={formErrors}
          />
        </div>
      </div>
    </AgpAppShell>
  );
}
