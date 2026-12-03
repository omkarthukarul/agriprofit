import snapshot from './reference-data/msamb-market-snapshot.json' with { type: 'json' };

const snapshotExpiryMs = 4 * 24 * 60 * 60 * 1000;

const aliases = [
  [/\bonions?\b|कांदा|प्याज|प्याज़/i, 'onion'],
  [/\btomato(?:es)?\b|टोमॅटो|टमाटर/i, 'tomato'],
  [/\b(?:rice|basmati)\b|तांदूळ|चावल/i, 'rice'],
  [/\b(?:okra|bhindi|lady'?s fingers?)\b|भेंडी|भिंडी/i, 'okra'],
  [/\b(?:pigeon peas?|toor|tur|arhar)\b|तूर|अरहर/i, 'pigeon pea'],
  [/\b(?:pearl millet|bajra)\b|बाजरी|बाजरा/i, 'pearl millet'],
  [/\bwheat\b|गहू|गेहूं|गेहूँ/i, 'wheat'],
];

const normalized = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const commodity = name => {
  const query = normalized(name);
  return aliases.find(([pattern]) => pattern.test(query))?.[1] || query;
};

function matches(row, { cropName, state }) {
  const crop = commodity(cropName);
  const region = normalized(state);
  return (!crop || commodity(row.cropName).includes(crop))
    && (!region || normalized(row.state) === region);
}

const records = snapshot.observations.map((row, index) => ({
  id: `msamb-${row.date}-${index}`,
  cropName: row.cropName,
  district: row.district,
  state: snapshot.state,
  market: row.marketName,
  marketName: row.marketName,
  variety: row.variety,
  arrivalDate: row.date,
  observedAt: new Date(`${row.date}T00:00:00+05:30`).toISOString(),
  // One quintal is 100 kilograms and one rupee is 100 paise.
  pricePerKgPaise: row.averageRupeesPerQuintal,
  source: snapshot.source,
  sourceUrl: snapshot.sourceUrl,
  isSimulated: false,
}));

export const marketSnapshot = Object.freeze({
  source: snapshot.source,
  importedOn: snapshot.importedOn,
  observations: records.length,
});

export function getMandiPrices(query = {}, { fixtures, now = Date.now() } = {}) {
  if (fixtures) return fixtures.filter(row => matches(row, query));
  return records.filter(row => matches(row, query)).map(row => ({
    ...row,
    isStale: now - Date.parse(row.observedAt) >= snapshotExpiryMs,
  }));
}
