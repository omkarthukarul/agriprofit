import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoadRouting } from './road-routing.js';

const place = (district, state = 'Maharashtra') => ({ district, state, label: 'Private address' });
const corridor = { origin: place('Nashik'), hub: place('Pune'), destination: place('Mumbai') };

test('road estimates use only public district coordinates and preserve provenance', async () => {
  const requests = [];
  const route = createRoadRouting({
    getApiKey: () => 'test-key',
    clock: () => Date.parse('2026-12-03T00:00:00.000Z'),
    fetcher: async (url, options) => {
      requests.push({ url, options });
      const { coordinates } = JSON.parse(options.body);
      const legs = coordinates.slice(1).map(() => ({ distance: 160350, duration: 7690 }));
      return Response.json({
        routes: [{
          summary: { distance: 160350 * legs.length, duration: 7690 * legs.length },
          segments: legs,
        }],
      });
    },
  });
  const { direct, hub, reason } = await route(corridor);
  assert.equal(reason, null);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, 'https://api.heigit.org/openrouteservice/v2/directions/driving-car');
  assert.equal(requests[0].options.headers.Authorization, 'test-key');
  assert.ok(requests[0].options.signal instanceof AbortSignal);
  const directBody = JSON.parse(requests[0].options.body);
  assert.deepEqual(directBody.coordinates, [[73.7898, 19.9975], [72.8777, 19.076]]);
  assert.doesNotMatch(requests.map(({ options }) => options.body).join(''), /Private address|Nashik|Mumbai/);
  assert.deepEqual(direct, {
    distanceKm: 160.4,
    estimatedMinutes: 129,
    distanceSource: 'openrouteservice',
    distanceBasis: 'districtHeadquarters',
    calculatedAt: '2026-12-03T00:00:00.000Z',
    legs: [{ distanceKm: 160.4, estimatedMinutes: 129 }],
  });
  assert.equal(hub.distanceKm, 320.7);
  assert.equal(hub.estimatedMinutes, 257);
  assert.equal(hub.legs.length, 2);
  const second = await route({ ...corridor, origin: place('  NaSiK ') });
  assert.deepEqual(second.direct, direct);
  assert.deepEqual(second.hub, hub);
  assert.equal(requests.length, 2);
});

test('unconfigured, unsupported, and same-district routes never call the provider', async () => {
  let requests = 0;
  const fetcher = async () => { requests++; };
  const unconfigured = createRoadRouting({ getApiKey: () => ' ', fetcher });
  const route = createRoadRouting({ getApiKey: () => 'test-key', fetcher });
  assert.equal((await unconfigured(corridor)).reason, 'notConfigured');
  assert.equal((await route({ ...corridor, destination: place('Pune', 'Andhra Pradesh') })).reason, 'outsideCoverage');
  assert.equal((await route({ origin: place('Pune'), destination: place('Poona') })).reason, 'sameDistrict');
  assert.equal(requests, 0);
});

test('concurrent requests share work and unavailable routes retry after a brief backoff', async () => {
  let requests = 0;
  let currentTime = 0;
  const route = createRoadRouting({
    getApiKey: () => 'test-key',
    clock: () => currentTime,
    fetcher: async () => {
      requests++;
      return Response.json({ error: 'quota exceeded' }, { status: 429 });
    },
  });
  const args = { origin: corridor.origin, destination: corridor.destination };
  const [first, second] = await Promise.all([route(args), route(args)]);
  assert.deepEqual(first, { direct: null, hub: null, reason: 'providerUnavailable' });
  assert.deepEqual(second, first);
  assert.equal(requests, 1);
  await route(args);
  assert.equal(requests, 1);
  currentTime = 46_000;
  await route(args);
  assert.equal(requests, 2);
});
