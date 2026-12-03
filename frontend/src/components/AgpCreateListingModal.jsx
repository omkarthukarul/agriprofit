import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { useState } from 'react';
import { AgpModal } from './AgpModal.jsx';

export const AGP_LISTING_CATEGORY_OPTIONS = [
  { value: 'vegetables', label: 'Vegetables' },
  { value: 'fruits', label: 'Fruits' },
  { value: 'grains', label: 'Grains' },
  { value: 'pulses', label: 'Pulses' },
  { value: 'oilseeds', label: 'Oilseeds' },
  { value: 'spices', label: 'Spices' },
  { value: 'other', label: 'Other' },
];

const AGP_GRADE_OPTIONS = ['A', 'B', 'C'];

/**
 * Modal form to publish a new crop listing (`POST /listings`) matching
 * TL's live Zod schema (`agpListingCreateSchema`).
 */
export function AgpCreateListingModal({ isOpen, user, onClose, onCreate }) {
  const { t } = useAgpTranslation();
  const [cropName, setCropName] = useState('');
  const [category, setCategory] = useState('vegetables');
  const [batchCode, setBatchCode] = useState(`LOT-${Math.floor(420 + Math.random() * 500)}`);
  const [qualityGrade, setQualityGrade] = useState('A');
  const [availableKg, setAvailableKg] = useState('1000');
  const [priceRupees, setPriceRupees] = useState('28');
  const [district, setDistrict] = useState(user?.district || 'Nashik');
  const [stateName, setStateName] = useState(user?.state || 'Maharashtra');
  const [imageUrl, setImageUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    const qty = Number(availableKg);
    const price = Number(priceRupees);
    if (!Number.isInteger(qty) || qty <= 0) {
      setError('Available quantity must be a positive whole number in kg.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Asking price must be greater than ₹0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        cropName: cropName.trim(),
        category,
        batchCode: batchCode.trim().toUpperCase(),
        qualityGrade,
        availableKg: qty,
        pricePerKgPaise: Math.round(price * 100),
        district: district.trim(),
        state: stateName.trim(),
      };
      if (imageUrl.trim()) {
        payload.imageUrl = imageUrl.trim();
      }
      await onCreate(payload);
      setCropName('');
      setBatchCode(`LOT-${Math.floor(420 + Math.random() * 500)}`);
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Could not create listing.');
      if (err?.fields) {
        setFieldErrors(err.fields);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AgpModal
      isOpen={isOpen}
      onClose={onClose}
      title={t("Create Crop Listing")}
      subtitle={t("Publish a verified B2B/B2G bulk produce lot (integer kg, INR/kg).")}
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {error ? (
          <div role="alert" className="sm:col-span-2 p-3 rounded-md bg-error-container text-on-error-container text-body-md">
            {error}
          </div>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Crop Name *")}</span>
          <input
            type="text"
            required
            minLength={2}
            maxLength={60}
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            placeholder={t("e.g. Nashik Red Onion")}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.cropName ? (
            <span className="text-label-sm text-error">{fieldErrors.cropName}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Category *")}</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md bg-surface-card"
          >
            {AGP_LISTING_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Batch Code *")}</span>
          <input
            type="text"
            required
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9-]+"
            value={batchCode}
            onChange={(e) => setBatchCode(e.target.value)}
            placeholder="LOT-420"
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md font-mono"
          />
          {fieldErrors.batchCode ? (
            <span className="text-label-sm text-error">{fieldErrors.batchCode}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Quality Grade *")}</span>
          <select
            value={qualityGrade}
            onChange={(e) => setQualityGrade(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md bg-surface-card"
          >
            {AGP_GRADE_OPTIONS.map((grade) => (
              <option key={grade} value={grade}>
                {t("Grade") + " "}{grade}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Available Quantity (kg) *")}</span>
          <input
            type="number"
            required
            min="1"
            step="1"
            value={availableKg}
            onChange={(e) => setAvailableKg(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md agp-tabular"
          />
          {fieldErrors.availableKg ? (
            <span className="text-label-sm text-error">{fieldErrors.availableKg}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Asking Price (₹ / kg) *")}</span>
          <input
            type="number"
            required
            min="1"
            step="0.5"
            value={priceRupees}
            onChange={(e) => setPriceRupees(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md agp-tabular"
          />
          {fieldErrors.pricePerKgPaise ? (
            <span className="text-label-sm text-error">{fieldErrors.pricePerKgPaise}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("District *")}</span>
          <input
            type="text"
            required
            minLength={2}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("State *")}</span>
          <input
            type="text"
            required
            minLength={2}
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md"
          />
        </label>

        <label className="sm:col-span-2 flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">
            {t("Crop Photo URL (optional — local illustration used if blank)")}
          </span>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="min-h-[44px] rounded-md border border-outline px-3 py-2 text-body-md"
          />
          {fieldErrors.imageUrl ? (
            <span className="text-label-sm text-error">{fieldErrors.imageUrl}</span>
          ) : null}
        </label>

        <div className="sm:col-span-2 flex justify-end gap-3 pt-2 border-t border-outline">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-md border border-outline font-label text-label-lg hover:bg-surface"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[44px] px-5 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-50"
          >
            {isSubmitting ? t("Publishing...") : t("Publish Listing")}
          </button>
        </div>
      </form>
    </AgpModal>
  );
}
