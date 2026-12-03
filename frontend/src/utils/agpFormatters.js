/**
 * Shared AgriProfit formatting, routing and asset helpers.
 * Purpose: normalize Indian currency (paise -> INR), weights (kg), IST dates,
 * role labels/home paths and local crop asset mapping.
 */

function agpLocale() {
  let language = globalThis.document?.documentElement.lang;
  try {
    language = globalThis.localStorage?.getItem('agp_language') || language;
  } catch {
    // Use the document language when storage is unavailable.
  }
  return language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
}

export const AGP_ROLE_META = {
  farmer: {
    label: 'Farmer',
    portalTitle: 'Farmer Portal',
    homePath: '/app/farmer',
    subtitle: 'Sell & optimize',
  },
  wholesaler: {
    label: 'Wholesaler',
    portalTitle: 'Wholesaler B2B',
    homePath: '/app/marketplace',
    subtitle: 'Bulk B2B buyer',
  },
  deliveryPartner: {
    label: 'Delivery Partner',
    portalTitle: 'Logistics Fleet',
    homePath: '/app/delivery',
    subtitle: 'Fleet & trips',
  },
  hubManager: {
    label: 'Hub Manager',
    portalTitle: 'Hub Operations',
    homePath: '/app/hub',
    subtitle: 'Verify & dispatch',
  },
  government: {
    label: 'Government Buyer',
    portalTitle: 'Gov Procurement',
    homePath: '/app/government',
    subtitle: 'Institutional buyer & analytics',
  },
};

export function agpRoleLabel(role) {
  return AGP_ROLE_META[role]?.label || 'Platform Member';
}

export function agpRoleHomePath(role) {
  if (role === 'admin') return '/app/operations';
  return AGP_ROLE_META[role]?.homePath || '/login';
}

/**
 * Format integer paise as Indian Rupees (e.g. 2550000 -> "₹25,500").
 * Shows two decimals only when paise is not a whole rupee or decimals=true.
 */
export function agpFormatMoney(paise, { decimals } = {}) {
  const numeric = Number(paise);
  if (!Number.isFinite(numeric)) {
    return '₹0';
  }
  const rupees = numeric / 100;
  const hasFraction = Math.abs(numeric % 100) !== 0;
  const fractionDigits = decimals === true ? 2 : decimals === false ? 0 : hasFraction ? 2 : 0;

  return `₹${rupees.toLocaleString(agpLocale(), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`;
}

/**
 * Format integer kilograms with Indian comma grouping (e.g. 1000 -> "1,000 kg").
 */
export function agpFormatKg(kg) {
  const numeric = Number(kg);
  if (!Number.isFinite(numeric)) {
    return '0 kg';
  }
  return Math.round(numeric).toLocaleString(agpLocale(), { style: 'unit', unit: 'kilogram' });
}

/**
 * Format ISO date string in IST (`03 Dec 2026`).
 */
export function agpFormatDate(isoValue) {
  if (!isoValue) {
    return '—';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleDateString(agpLocale(), {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Format ISO timestamp in IST (`03 Dec 2026, 01:05 PM IST`).
 */
export function agpFormatDateTime(isoValue) {
  if (!isoValue) {
    return '—';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const formatted = date.toLocaleString(agpLocale(), {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${formatted} IST`;
}

export function agpGetInitials(name) {
  if (!name || typeof name !== 'string') {
    return 'AP';
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'AP';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function agpGetCropImageUrl(cropName = '', category = '', explicitUrl = '') {
  if (explicitUrl && /^(\/|https?:\/\/)/i.test(explicitUrl)) {
    return explicitUrl;
  }
  const normalized = `${cropName} ${category}`.toLowerCase();
  if (normalized.includes('onion')) {
    return '/images/crop-onion.svg';
  }
  if (normalized.includes('tomato')) {
    return '/images/crop-tomato.svg';
  }
  if (normalized.includes('mango') || normalized.includes('fruit')) {
    return '/images/crop-mango.svg';
  }
  if (normalized.includes('dal') || normalized.includes('pulse') || normalized.includes('toor')) {
    return '/images/crop-pulses.svg';
  }
  return '/images/crop-grain.svg';
}

export function agpMinutesToEta(minutes) {
  const numeric = Number(minutes);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return '—';
  }
  const hrs = Math.floor(numeric / 60);
  const mins = Math.round(numeric % 60);
  const locale = agpLocale();
  if (locale !== 'en-IN') {
    const unit = (value, name) => value.toLocaleString(locale, {style:'unit', unit:name});
    return [hrs && unit(hrs, 'hour'), mins && unit(mins, 'minute')].filter(Boolean).join(' ');
  }
  if (hrs === 0) {
    return `${mins}m`;
  }
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}
