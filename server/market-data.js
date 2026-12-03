import { createHash } from 'node:crypto';

const resource = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';
const sourceUrl = 'https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi';
const source = 'AGMARKNET (data.gov.in)';
const minute = 60_000;
const day = 24 * 60 * minute;
const istOffset = 330 * minute;
const cacheLimit = 80;

// Translate listing descriptions into AGMARKNET's commodity names. A market
// observation remains a reference for the reported variety, grade and market.
const listedCommodities = [
  [/\bonions?\b/i, 'Onion'],
  [/\btomato(?:es)?\b/i, 'Tomato'],
  [/\bmango(?:es)?\b/i, 'Mango'],
  [/\brice\b/i, 'Rice'],
  [/\b(?:okra|bhindi|ladies fingers?)\b/i, 'Bhindi(Ladies Finger)'],
  [/\b(?:toor|tur|arhar) dal\b/i, 'Arhar Dal(Tur Dal)'],
  [/\b(?:toor|tur|arhar|pigeon peas?)\b/i, 'Arhar (Tur/Red Gram)(Whole)'],
];
const clean = value => typeof value === 'string' ? value.trim().slice(0, 120) : '';
const equal = (a, b) => a.toLowerCase() === b.toLowerCase();

function commodityFor(cropName) {
  return listedCommodities.find(([pattern]) => pattern.test(cropName))?.[1] || cropName;
}

function arrivalDay(value) {
  const dates = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  const iso = dates ? [dates[3], dates[2], dates[1]].join('-') : value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const utcMidnight = Date.parse(iso);
  if (!Number.isFinite(utcMidnight) || new Date(utcMidnight).toISOString().slice(0, 10) !== iso) return null;
  return { date: iso, timestamp: utcMidnight - istOffset };
}

function pricePaisePerKg(value) {
  if (!['number', 'string'].includes(typeof value) || (typeof value === 'string' && !/^\d+(?:\.\d+)?$/.test(value.trim()))) return null;
  // One quintal is 100 kg, and one rupee is 100 paise.
  // INR/quintal and paise/kg therefore have the same numerical value.
  const price = Math.round(Number(value));
  return Number.isSafeInteger(price) && price > 0 && price <= 10_000_000 ? price : null;
}

function normalize(row, timestamp) {
  if (!row || typeof row !== 'object') return null;
  const state = clean(row.state);
  const district = clean(row.district);
  const marketName = clean(row.market);
  const cropName = clean(row.commodity);
  const variety = clean(row.variety);
  const grade = clean(row.grade);
  const arrived = arrivalDay(clean(row.arrival_date));
  const price = pricePaisePerKg(row.modal_price);
  if (!state || !marketName || !cropName || !price || !arrived || arrived.timestamp > timestamp) return null;
  const identity = [state, district, marketName, cropName, variety, grade, arrived.date];
  const id = createHash('sha256').update(JSON.stringify(identity)).digest('hex').slice(0, 24);
  return {
    id: 'agmarknet-' + id,
    state, district, marketName, market: marketName, cropName, variety, grade,
    arrivalDate: arrived.date,
    observedAt: new Date(arrived.timestamp).toISOString(),
    pricePerKgPaise: price,
    source, sourceUrl,
    isSimulated: false,
  };
}

function fallback(fixtures, cropName, state, reason) {
  const commodity = commodityFor(cropName);
  return fixtures
    .filter(row => (!cropName || clean(row.cropName).toLowerCase().includes(cropName.toLowerCase())
      || equal(commodityFor(clean(row.cropName)), commodity))
      && (!state || equal(clean(row.state), state)))
    .map(row => ({ ...row, source: 'demo', isSimulated: true, fallbackReason: reason }));
}

export function createMandiProvider({
  apiKey = process.env.DATA_GOV_API_KEY,
  fetcher = fetch,
  now = Date.now,
  timeoutMs = 3500,
} = {}) {
  const cache = new Map();
  const inFlight = new Map();

  function cacheResult(key, result, lifetime) {
    cache.delete(key);
    cache.set(key, { ...result, expires: now() + lifetime });
    if (cache.size > cacheLimit) cache.delete(cache.keys().next().value);
    return result;
  }

  async function getReported(cropName, state) {
    const commodity = commodityFor(cropName);
    const url = new URL(resource);
    // The official sample key is intended for testing. Use the deployment's key.
    url.searchParams.set('api-key', apiKey.trim());
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '100');
    if (state) url.searchParams.set('filters[state.keyword]', state);
    if (commodity) url.searchParams.set('filters[commodity]', commodity);

    const response = await fetcher(url, {
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'error',
      headers: { accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Market feed unavailable');
    const payload = await response.json();
    if (!Array.isArray(payload?.records) || (payload.status && payload.status !== 'ok')) {
      throw new Error('Unexpected market feed response');
    }

    const timestamp = now();
    const unique = new Map();
    for (const record of payload.records.slice(0, 100)) {
      const row = normalize(record, timestamp);
      if (!row || (commodity && !equal(row.cropName, commodity)) || (state && !equal(row.state, state))) continue;
      unique.set(row.id, row);
    }
    return [...unique.values()].sort((a, b) => b.observedAt.localeCompare(a.observedAt)
      || a.marketName.localeCompare(b.marketName));
  }

  return async function getPrices(query = {}, { fixtures = [] } = {}) {
    const cropName = clean(query.cropName);
    const state = clean(query.state);
    if (!apiKey?.trim()) return fallback(fixtures, cropName, state, 'not-configured');

    const key = JSON.stringify([commodityFor(cropName).toLowerCase(), state.toLowerCase()]);
    let result = cache.get(key);
    if (!result || result.expires <= now()) {
      if (!inFlight.has(key)) {
        const pending = getReported(cropName, state)
          .then(rows => cacheResult(key, { rows, reason: 'no-data' }, rows.length ? 15 * minute : 2 * minute))
          .catch(() => cacheResult(key, { rows: [], reason: 'unavailable' }, minute))
          .finally(() => inFlight.delete(key));
        inFlight.set(key, pending);
      }
      result = await inFlight.get(key);
    }
    if (!result.rows.length) return fallback(fixtures, cropName, state, result.reason);
    return result.rows.map(row => ({
      ...row,
      isStale: now() - Date.parse(row.observedAt) >= 4 * day,
    }));
  };
}

export const getMandiPrices = createMandiProvider();
