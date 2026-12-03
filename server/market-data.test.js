import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMandiProvider } from './market-data.js';

const currentTime = Date.parse('2026-06-05T06:30:00.000Z');
const observation = {
  state: 'Maharashtra',
  district: 'Nashik',
  market: 'Lasalgaon',
  commodity: 'Onion',
  variety: 'Red',
  grade: 'FAQ',
  arrival_date: '05/06/2026',
  modal_price: '1875.49',
};
const fixtures = [
  { cropName: 'Red Onion', state: 'Maharashtra', pricePerKgPaise: 2500, source: 'demo', isSimulated: true },
  { cropName: 'Tomato', state: 'Maharashtra', pricePerKgPaise: 3200, source: 'demo', isSimulated: true },
];
const query = { cropName: 'Nashik Red Onion', state: 'Maharashtra' };

test('queries the official feed once and validates, labels and converts reported observations', async () => {
  let calls = 0;
  const provider = createMandiProvider({
    apiKey: 'fixture-key',
    now: () => currentTime,
    fetcher: async (url, options) => {
      calls += 1;
      assert.equal(url.hostname, 'api.data.gov.in');
      assert.equal(url.searchParams.get('api-key'), 'fixture-key');
      assert.equal(url.searchParams.get('filters[state.keyword]'), 'Maharashtra');
      assert.equal(url.searchParams.get('filters[commodity]'), 'Onion');
      assert.equal(options.redirect, 'error');
      return new Response(JSON.stringify({ status: 'ok', records: [
        observation,
        observation,
        { ...observation, arrival_date: '30/02/2026' },
        { ...observation, arrival_date: '06/06/2026' },
        { ...observation, arrival_date: '01/06/2026', modal_price: '1525.5' },
        { ...observation, state: 'Punjab' },
        { ...observation, commodity: 'Potato' },
        { ...observation, modal_price: '-10' },
        { ...observation, modal_price: null },
      ] }));
    },
  });
  const [rows, sameRows] = await Promise.all([provider(query), provider(query)]);
  assert.equal(calls, 1);
  assert.deepEqual(rows, sameRows);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].pricePerKgPaise, 1875);
  assert.equal(rows[0].arrivalDate, '2026-06-05');
  assert.equal(rows[0].observedAt, '2026-06-04T18:30:00.000Z');
  assert.equal(rows[0].source, 'AGMARKNET (data.gov.in)');
  assert.equal(new URL(rows[0].sourceUrl).hostname, 'data.gov.in');
  assert.equal(rows[0].sourceUrl.includes('fixture-key'), false);
  assert.equal(rows[0].isSimulated, false);
  assert.equal(rows[0].isStale, false);
  assert.equal(rows[1].pricePerKgPaise, 1526);
  assert.equal(rows[1].isStale, true);
  assert.deepEqual(await provider(query), rows);
  assert.equal(calls, 1);
});

test('labels scoped fixture fallback when the official feed is unconfigured, unavailable or empty', async () => {
  const unconfigured = createMandiProvider({
    apiKey: '',
    fetcher: () => assert.fail('Must not call feed without a key'),
  });
  const offline = createMandiProvider({
    apiKey: 'fixture-key',
    fetcher: async () => new Response(null, { status: 503 }),
  });
  const empty = createMandiProvider({
    apiKey: 'fixture-key',
    fetcher: async () => new Response(JSON.stringify({ status: 'ok', records: [] })),
  });
  for (const [provider, reason] of [[unconfigured, 'not-configured'], [offline, 'unavailable'], [empty, 'no-data']]) {
    const rows = await provider(query, { fixtures });
    assert.deepEqual(rows, [{ ...fixtures[0], fallbackReason: reason }]);
  }
  assert.deepEqual(await offline({ ...query, state: 'Punjab' }, { fixtures }), []);
});

test('refreshes a cached report after the freshness window', async () => {
  let now = currentTime;
  let calls = 0;
  const provider = createMandiProvider({
    apiKey: 'fixture-key',
    now: () => now,
    fetcher: async () => new Response(JSON.stringify({ records: [
      { ...observation, modal_price: String(1000 + ++calls) },
    ] })),
  });
  assert.equal((await provider(query))[0].pricePerKgPaise, 1001);
  now += 14 * 60_000;
  assert.equal((await provider(query))[0].pricePerKgPaise, 1001);
  now += 61_000;
  assert.equal((await provider(query))[0].pricePerKgPaise, 1002);
});
