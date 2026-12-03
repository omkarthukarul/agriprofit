const directionsUrl = 'https://api.heigit.org/openrouteservice/v2/directions/driving-car';
const cacheDurationMs = 30 * 60 * 1000;
const retryAfterMs = 45 * 1000;
const maxCacheEntries = 128;

// Approximate coordinates of public district headquarters. Longitude comes first.
// The route is an estimate between these anchors, never a door-to-door quote.
const districtHeadquarters = new Map(Object.entries({
  ahilyanagar: [74.7496, 19.0952],
  akola: [77.0000, 20.7000],
  amravati: [77.7523, 20.9374],
  beed: [75.7601, 18.9901],
  chandrapur: [79.2961, 19.9615],
  'chhatrapati sambhajinagar': [75.3433, 19.8762],
  dharashiv: [76.0419, 18.1861],
  dhule: [74.7749, 20.9042],
  gadchiroli: [80.0052, 20.1809],
  gondia: [80.1961, 21.4624],
  hingoli: [77.1198, 19.7173],
  jalgaon: [75.5626, 21.0077],
  jalna: [75.8816, 19.8347],
  kolhapur: [74.2433, 16.7050],
  latur: [76.5604, 18.4088],
  mumbai: [72.8777, 19.0760],
  nagpur: [79.0882, 21.1458],
  nanded: [77.3210, 19.1383],
  nandurbar: [74.2440, 21.3667],
  nashik: [73.7898, 19.9975],
  palghar: [72.7655, 19.6967],
  parbhani: [76.7748, 19.2608],
  pune: [73.8567, 18.5204],
  raigad: [72.8720, 18.6554],
  ratnagiri: [73.3120, 16.9902],
  sangli: [74.5815, 16.8524],
  satara: [73.9930, 17.6805],
  sindhudurg: [73.6892, 16.1064],
  solapur: [75.9064, 17.6599],
  thane: [72.9781, 19.2183],
  wardha: [78.6022, 20.7453],
  washim: [77.1391, 20.1115],
  yavatmal: [78.1204, 20.3899],
}));

const districtAliases = new Map(Object.entries({
  ahmednagar: 'ahilyanagar',
  aurangabad: 'chhatrapati sambhajinagar',
  'mumbai city': 'mumbai',
  'mumbai suburban': 'mumbai',
  nasik: 'nashik',
  osmanabad: 'dharashiv',
  poona: 'pune',
  raygad: 'raigad',
}));

function normalize(value) {
  return typeof value === 'string' ? value.trim().toLowerCase().replace(/\s+/g, ' ') : '';
}

function districtAnchor(place) {
  if (normalize(place?.state) !== 'maharashtra') return null;
  const district = normalize(place.district);
  return districtHeadquarters.get(districtAliases.get(district) ?? district) ?? null;
}

function toMetric(summary) {
  if (!Number.isFinite(summary?.distance) || summary.distance <= 0 ||
      !Number.isFinite(summary?.duration) || summary.duration <= 0) return null;
  return {
    distanceKm: Math.round(summary.distance / 100) / 10,
    estimatedMinutes: Math.ceil(summary.duration / 60),
  };
}

export function createRoadRouting({
  getApiKey = () => process.env.OPENROUTESERVICE_API_KEY,
  fetcher = globalThis.fetch,
  clock = Date.now,
  timeoutMs = 3000,
} = {}) {
  const cache = new Map();
  const inFlight = new Map();

  async function requestRoute(coordinates, apiKey) {
    try {
      const response = await fetcher(directionsUrl, {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ coordinates, instructions: false, geometry: false }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) return null;
      const { routes } = await response.json();
      const route = routes?.[0];
      const total = toMetric(route?.summary);
      if (!total) return null;
      const legs = Array.isArray(route.segments) ? route.segments.map(toMetric) : [];
      return {
        ...total,
        distanceSource: 'openrouteservice',
        distanceBasis: 'districtHeadquarters',
        calculatedAt: new Date(clock()).toISOString(),
        legs: legs.length === coordinates.length - 1 && legs.every(Boolean) ? legs : [],
      };
    } catch {
      return null;
    }
  }

  async function getRoute(coordinates, apiKey) {
    if (coordinates.some((point, index) => !point || point === coordinates[index - 1])) return null;
    const key = JSON.stringify(coordinates);
    const cached = cache.get(key);
    if (cached && cached.expiresAt > clock()) return cached.value;
    if (inFlight.has(key)) return inFlight.get(key);
    const pending = requestRoute(coordinates, apiKey).then(value => {
      cache.delete(key);
      if (cache.size >= maxCacheEntries) cache.delete(cache.keys().next().value);
      cache.set(key, { value, expiresAt: clock() + (value ? cacheDurationMs : retryAfterMs) });
      return value;
    }).finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
    return pending;
  }

  return async function loadRoadMetrics({ origin, destination, hub } = {}) {
    const apiKey = getApiKey()?.trim();
    if (!apiKey) return { direct: null, hub: null, reason: 'notConfigured' };
    const start = districtAnchor(origin);
    const end = districtAnchor(destination);
    if (!start || !end) return { direct: null, hub: null, reason: 'outsideCoverage' };

    const waypoint = districtAnchor(hub);
    const canRouteDirect = start !== end;
    const canRouteViaHub = Boolean(waypoint && waypoint !== start && waypoint !== end);
    const [direct, viaHub] = await Promise.all([
      canRouteDirect ? getRoute([start, end], apiKey) : null,
      canRouteViaHub ? getRoute([start, waypoint, end], apiKey) : null,
    ]);
    const failed = (canRouteDirect && !direct) || (canRouteViaHub && !viaHub);
    return {
      direct,
      hub: viaHub,
      reason: failed ? 'providerUnavailable' : !direct && !viaHub ? 'sameDistrict' : null,
    };
  };
}

export const loadRoadMetrics = createRoadRouting();
