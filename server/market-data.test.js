import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMandiPrices, marketSnapshot } from './market-data.js';

test('MSAMB snapshot links to the source and preserves the reported date and unit conversion', () => {
  const rows = getMandiPrices({cropName:'Nashik Red Onion',state:'maharashtra'}, {
    now: Date.parse('2026-12-03T07:00:00Z'),
  });
  const lasalgaon = rows.find(row => row.marketName === 'Lasalgaon APMC');
  assert.equal(marketSnapshot.observations, 30);
  assert.equal(lasalgaon.pricePerKgPaise, 3225);
  assert.equal(lasalgaon.arrivalDate, '2026-12-02');
  assert.equal(lasalgaon.observedAt, '2026-12-01T18:30:00.000Z');
  assert.equal(lasalgaon.sourceUrl, 'https://www.msamb.com/Sakal.aspx');
  assert.equal(lasalgaon.variety, 'Red');
  assert.equal(lasalgaon.isSimulated, false);
  assert.equal(lasalgaon.isStale, false);
  assert.deepEqual(getMandiPrices({cropName:'Onion',state:'Gujarat'}), []);
});

test('shows older observations as historical without changing provenance', () => {
  const rows = getMandiPrices({cropName:'कांदा'}, { now:Date.parse('2026-12-09T00:00:00Z') });
  assert.ok(rows.length > 0);
  assert.ok(rows.every(row => row.isStale && !row.isSimulated && row.source === marketSnapshot.source));
});

test('keeps simulation fixtures separate from the market snapshot', () => {
  const fixture = { cropName:'Red Onion', state:'Maharashtra', isSimulated:true, source:'demo' };
  assert.deepEqual(getMandiPrices({cropName:'Onion'}, {fixtures:[fixture]}), [fixture]);
  assert.ok(getMandiPrices({cropName:'Onion'}).every(row => !row.isSimulated));
});
