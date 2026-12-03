import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { agpRoleLabel } from '../utils/agpFormatters.js';

/**
 * Editable profile form supporting role-specific schemas from PROFILE_CONTRACT.md.
 * Prevents editing email or role; omits empty optional strings to satisfy backend Zod rules.
 */
export function AgpProfileForm({ user, onSubmit, isSaving = false, errors = null }) {
  const { t } = useAgpTranslation();
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Role-specific fields
  const [farmName, setFarmName] = useState('');
  const [cropsText, setCropsText] = useState('');
  const [farmAreaHectares, setFarmAreaHectares] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [department, setDepartment] = useState('');
  const [receivingAddress, setReceivingAddress] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [capacityKg, setCapacityKg] = useState('');
  const [serviceArea, setServiceArea] = useState('');

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setPhone(user.phone || '');
    setDistrict(user.district || '');
    setStateName(user.state || '');
    setBio(user.bio || '');
    setAvatarUrl(user.avatarUrl || '');

    const p = user.profile || {};
    setFarmName(p.farmName || '');
    setCropsText(Array.isArray(p.crops) ? p.crops.join(', ') : '');
    setFarmAreaHectares(p.farmAreaHectares !== undefined ? String(p.farmAreaHectares) : '');
    setOrganizationName(p.organizationName || '');
    setBusinessType(p.businessType || '');
    setDepartment(p.department || '');
    setReceivingAddress(p.receivingAddress || '');
    setVehicleType(p.vehicleType || '');
    setCapacityKg(p.capacityKg !== undefined ? String(p.capacityKg) : '');
    setServiceArea(p.serviceArea || '');
  }, [user]);

  if (!user) return null;

  const fieldErrors = errors?.fields || {};

  function handleFormSubmit(event) {
    event.preventDefault();
    const patch = {
      displayName: displayName.trim(),
      district: district.trim(),
      state: stateName.trim(),
      bio: bio.trim(),
    };
    if (phone.trim()) {
      patch.phone = phone.trim();
    }
    if (avatarUrl.trim()) {
      patch.avatarUrl = avatarUrl.trim();
    }

    const roleProfile = {};
    if (user.role === 'farmer') {
      if (farmName.trim()) roleProfile.farmName = farmName.trim();
      const cropsList = cropsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cropsList.length > 0) roleProfile.crops = cropsList;
      if (farmAreaHectares !== '') roleProfile.farmAreaHectares = Number(farmAreaHectares);
    } else if (user.role === 'wholesaler') {
      if (organizationName.trim()) roleProfile.organizationName = organizationName.trim();
      if (businessType.trim()) roleProfile.businessType = businessType.trim();
      if (receivingAddress.trim()) roleProfile.receivingAddress = receivingAddress.trim();
    } else if (user.role === 'deliveryPartner') {
      if (vehicleType.trim()) roleProfile.vehicleType = vehicleType.trim();
      if (capacityKg !== '') roleProfile.capacityKg = Number(capacityKg);
      if (serviceArea.trim()) roleProfile.serviceArea = serviceArea.trim();
    } else if (user.role === 'government') {
      if (organizationName.trim()) roleProfile.organizationName = organizationName.trim();
      if (department.trim()) roleProfile.department = department.trim();
      if (receivingAddress.trim()) roleProfile.receivingAddress = receivingAddress.trim();
    }

    if (Object.keys(roleProfile).length > 0) {
      patch.profile = roleProfile;
    }

    onSubmit(patch);
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="bg-surface-card border border-outline rounded-lg p-6 shadow-card flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-outline">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">{t("Edit Profile Details")}</h2>
          <p className="font-body text-body-md text-on-surface-muted">
            {t("Public identity and private operational details for") + " "}{agpRoleLabel(user.role)}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-surface border border-outline font-label text-label-md text-on-surface-muted">
          {t("Role Locked:") + " "}{agpRoleLabel(user.role)}
        </span>
      </div>

      {errors?.message ? (
        <div role="alert" className="p-3 rounded-md bg-error-container text-on-error-container text-body-md">
          {errors.message}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Email (read-only)")}</span>
          <input
            type="email"
            value={user.email || ''}
            disabled
            className="min-h-[44px] rounded-md border border-outline bg-surface px-3.5 py-2 text-body-md text-on-surface-muted cursor-not-allowed"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Display Name *")}</span>
          <input
            type="text"
            required
            minLength={2}
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.displayName ? (
            <span className="text-label-sm text-error">{fieldErrors.displayName}</span>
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
            className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.district ? (
            <span className="text-label-sm text-error">{fieldErrors.district}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("State *")}</span>
          <input
            type="text"
            required
            minLength={2}
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.state ? (
            <span className="text-label-sm text-error">{fieldErrors.state}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Phone (Private)")}</span>
          <input
            type="tel"
            value={phone}
            placeholder="+91-9800000000"
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.phone ? (
            <span className="text-label-sm text-error">{fieldErrors.phone}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Avatar URL (Optional)")}</span>
          <input
            type="url"
            value={avatarUrl}
            placeholder="https://..."
            onChange={(e) => setAvatarUrl(e.target.value)}
            className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.avatarUrl ? (
            <span className="text-label-sm text-error">{fieldErrors.avatarUrl}</span>
          ) : null}
        </label>

        <label className="sm:col-span-2 flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">{t("Bio / Business Summary")}</span>
          <textarea
            rows={2}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {fieldErrors.bio ? (
            <span className="text-label-sm text-error">{fieldErrors.bio}</span>
          ) : null}
        </label>
      </div>

      {/* Role-specific fields */}
      <div className="pt-4 border-t border-outline grid grid-cols-1 sm:grid-cols-2 gap-4">
        {user.role === 'farmer' ? (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Farm Name")}</span>
              <input
                type="text"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder={t("e.g. Patil Farms")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Farm Area (Hectares)")}</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={farmAreaHectares}
                onChange={(e) => setFarmAreaHectares(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md agp-tabular"
              />
            </label>
            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                {t("Primary Crops (comma-separated)")}
              </span>
              <input
                type="text"
                value={cropsText}
                onChange={(e) => setCropsText(e.target.value)}
                placeholder={t("Onion, Tomato, Toor Dal")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
          </>
        ) : null}

        {user.role === 'wholesaler' ? (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Organization Name")}</span>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder={t("e.g. Shah Traders")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Business Type")}</span>
              <input
                type="text"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                placeholder={t("Wholesaler / Mandi Trader")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                {t("Receiving Address (Private, required before placing bulk orders)")}
              </span>
              <input
                type="text"
                value={receivingAddress}
                onChange={(e) => setReceivingAddress(e.target.value)}
                placeholder={t("Market Yard, Gultekdi, Pune")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
          </>
        ) : null}

        {user.role === 'deliveryPartner' ? (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Vehicle Type")}</span>
              <input
                type="text"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                placeholder={t("e.g. 2.5T Eicher Mini-Truck")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                {t("Vehicle Capacity (kg, required to accept jobs)")}
              </span>
              <input
                type="number"
                min="0"
                step="50"
                value={capacityKg}
                onChange={(e) => setCapacityKg(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md agp-tabular"
              />
            </label>
            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Service Corridor / Area")}</span>
              <input
                type="text"
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                placeholder={t("Nashik to Pune corridor")}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
          </>
        ) : null}

        {user.role === 'government' ? (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Organization Name")}</span>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Department")}</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                {t("Official Receiving Address (Private)")}
              </span>
              <input
                type="text"
                value={receivingAddress}
                onChange={(e) => setReceivingAddress(e.target.value)}
                className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md"
              />
            </label>
          </>
        ) : null}

        {user.role === 'hubManager' ? (
          <div className="sm:col-span-2 p-3.5 rounded-md bg-surface border border-outline text-body-md text-on-surface-muted">
            {t("Assigned Hub ID:")}{' '}
            <span className="font-mono text-mono-sm text-on-surface">
              {user.profile?.hubId || t("Assigned by TL")}
            </span>
            {t(". Hub assignment is managed operationally and cannot be modified here.")}
          </div>
        ) : null}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-[44px] px-5 rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container disabled:opacity-60 inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{isSaving ? t("Saving Profile...") : t("Save Changes")}</span>
        </button>
      </div>
    </form>
  );
}
