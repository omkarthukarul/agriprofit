import { agpApiRequest, AgpApiError } from './agpApiRequest.js';
import { agpDemoStore } from '../mocks/agpDemoStore.js';

async function agpWithFallback({ isDemoSession, liveCall, mockCall }) {
  const result = await (isDemoSession ? mockCall() : liveCall());
  return {
    ...(result && result.meta !== undefined ? result : { data: result }),
    dataSource: isDemoSession ? 'demo-mock' : 'live',
  };
}

export async function agpCheckHealth() {
  return agpApiRequest('/health');
}

export async function agpLogin({ email, password }) {
  return agpApiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export async function agpRegister({ email, password, role, displayName, district, state }) {
  return agpApiRequest('/auth/register', {
    method: 'POST',
    body: { email, password, role, displayName, district, state },
  });
}

export async function agpFetchMe() {
  return agpApiRequest('/auth/me');
}

export async function agpUpdateMyProfile(patch, { isDemoSession = false, userId } = {}) {
  if (isDemoSession) {
    return {
      data: agpDemoStore.updateOwnProfile(userId, patch),
      dataSource: 'demo-mock',
    };
  }
  const data = await agpApiRequest('/profiles/me', {
    method: 'PATCH',
    body: patch,
  });
  return { data, dataSource: 'live' };
}

export async function agpGetPublicProfile(id, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/profiles/${id}`),
    mockCall: () => {
      const profile = agpDemoStore.getPublicProfile(id);
      if (!profile) {
        throw new AgpApiError({ status: 404, code: 'NOT_FOUND', message: 'Profile not found' });
      }
      return profile;
    },
  });
}

export async function agpGetProfileReviews(id, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/profiles/${id}/reviews`, { preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getProfileReviews(id),
  });
}

export async function agpGetListings(query = {}, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/listings', { query, preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getListings(query),
  });
}

export async function agpGetListingDistricts() {
  const districts = [];
  let page = 1;
  let total;
  do {
    const result = await agpApiRequest('/listings/districts', {
      query: { page, limit: 50 },
      preserveEnvelope: true,
    });
    if (!result.data?.length) break;
    districts.push(...result.data);
    total = result.meta?.total ?? districts.length;
    page += 1;
  } while (districts.length < total);
  return districts;
}

export async function agpGetListingById(id, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/listings/${id}`),
    mockCall: () => agpDemoStore.getListingById(id),
  });
}

export async function agpCreateListing(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/listings', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createListing(actorUser, payload),
  });
}

export async function agpUpdateListing(id, patch, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/listings/${id}`, { method: 'PATCH', body: patch }),
    mockCall: () => agpDemoStore.updateListing(id, patch),
  });
}

export async function agpGetMandiPrices(query = {}, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/mandi-prices', { query: { limit: 50, ...query } }),
    mockCall: () => agpDemoStore.getMandiPrices(query),
  });
}

export async function agpRunProfitOptimizer(payload, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/optimizer/profit', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.optimizeProfit(payload),
  });
}

export async function agpRunRouteOptimizer(payload, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/optimizer/routes', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.optimizeRoutes(payload),
  });
}

export async function agpCreateOrder(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/orders', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createOrder(actorUser, payload),
  });
}

export async function agpGetOrders(query = {}, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/orders', { query, preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getOrders(actorUser, query),
  });
}

export async function agpGetOrderById(id, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/orders/${id}`),
    mockCall: () => agpDemoStore.getOrderById(id),
  });
}

export async function agpGetOrderRouteOptions(id, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/orders/${id}/route-options`),
    mockCall: () => agpDemoStore.getOrderRouteOptions(id),
  });
}

export async function agpTransitionOrder(id, action, { isDemoSession = false, optionId } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/orders/${id}/${action}`, { method: 'POST', body: action === 'confirm' && optionId ? { routeId: optionId } : {} }),
    mockCall: () => agpDemoStore.transitionOrder(id, action, { optionId }),
  });
}

async function agpGetJobPages(query) {
  if (query.page !== undefined || query.limit !== undefined) {
    return agpApiRequest('/delivery-jobs', { query, preserveEnvelope: true });
  }
  const first = await agpApiRequest('/delivery-jobs', { query: { ...query, page: 1, limit: 50 }, preserveEnvelope: true });
  const data = [...first.data];
  const total = first.meta?.total ?? data.length;
  const pages = Math.ceil(total / (first.meta?.limit || 50));
  for (let page = 2; page <= pages; page += 1) {
    const next = await agpApiRequest('/delivery-jobs', { query: { ...query, page, limit: 50 }, preserveEnvelope: true });
    data.push(...next.data);
  }
  return { data, meta: { ...first.meta, total } };
}

export async function agpGetDeliveryJobs(query = {}, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpGetJobPages(query),
    mockCall: () => agpDemoStore.getDeliveryJobs(actorUser, query),
  });
}

export async function agpAcceptDeliveryJob(id, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/delivery-jobs/${id}/accept`, { method: 'POST', body: {} }),
    mockCall: () => agpDemoStore.acceptDeliveryJob(actorUser, id),
  });
}

export async function agpUpdateJobStatus(id, status, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/delivery-jobs/${id}/status`, { method: 'POST', body: { status } }),
    mockCall: () => agpDemoStore.updateJobStatus(id, status),
  });
}

export async function agpGetHubs({ isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/hubs'),
    mockCall: () => agpDemoStore.getHubs(),
  });
}

export async function agpGetHubIncoming({ isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/hub/incoming'),
    mockCall: () => agpDemoStore.getHubIncoming(),
  });
}

export async function agpGetHubInventory({ isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/hub/inventory'),
    mockCall: () => agpDemoStore.getHubInventory(),
  });
}

export async function agpHubReceive(payload, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/hub/receive', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.hubReceive(payload),
  });
}

export async function agpHubReinspect(payload) {
  return agpApiRequest('/hub/reinspect', { method: 'POST', body: payload });
}

export async function agpHubDispatch(payload, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/hub/dispatch', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.hubDispatch(payload),
  });
}

export async function agpGetSamples({ isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/samples', { preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getSamples(actorUser),
  });
}

export async function agpCreateSample(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/samples', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createSample(actorUser, payload),
  });
}

export async function agpUpdateSampleStatus(id, status, { isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest(`/samples/${id}/status`, { method: 'POST', body: { status } }),
    mockCall: () => agpDemoStore.updateSampleStatus(id, status),
  });
}

export async function agpCreateReview(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/reviews', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createReview(actorUser, payload),
  });
}

export async function agpGetRequirements({ isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/requirements', { preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getRequirements(),
  });
}

export async function agpCreateRequirement(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/requirements', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createRequirement(actorUser, payload),
  });
}

export async function agpGetGovernmentAnalytics({ isDemoSession = false } = {}) {
  return agpWithFallback({
    isDemoSession,
    liveCall: () => agpApiRequest('/analytics/government'),
    mockCall: () => agpDemoStore.getGovernmentAnalytics(),
  });
}
