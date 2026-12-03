/**
 * Centralized AgriProfit HTTP API client following docs/API_CONTRACT.md.
 * Purpose: send JSON requests, attach bearer token from memory/session,
 * unwrap `{ data }` (and `{ data, meta }` for paginated lists), and map
 * structured `{ error: { code, message, fields } }` responses.
 * Inputs: relative API path (e.g. "/listings") and fetch options.
 * Side effects: performs network requests via fetch.
 */

const AGP_API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

let agpInMemoryToken = null;

export function agpSetAuthToken(token) {
  agpInMemoryToken = token || null;
}

export function agpGetAuthToken() {
  return agpInMemoryToken;
}

export class AgpApiError extends Error {
  constructor({ status, code, message, fields = null, isNetwork = false }) {
    super(message || 'Request failed');
    this.name = 'AgpApiError';
    this.status = status || 0;
    this.code = code || 'UNKNOWN_ERROR';
    this.fields = fields;
    this.isNetwork = isNetwork;
  }
}

function agpBuildUrl(path, query) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${AGP_API_BASE}${cleanPath}`;
  if (!query || typeof query !== 'object') {
    return url;
  }
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(query)) {
    if (val !== undefined && val !== null && val !== '') {
      params.set(key, String(val));
    }
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

/**
 * Performs an API request and unwraps contract envelopes.
 * - Single-entity responses (`{ data }`) resolve to `json.data`.
 * - List responses (`{ data, meta }`) resolve to `{ data: json.data, meta: json.meta }`.
 * - Errors throw `AgpApiError` with status, code, message, and fields.
 */
export async function agpApiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    query,
    headers = {},
    token = agpInMemoryToken,
    signal,
    preserveEnvelope = false,
  } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(agpBuildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      throw networkErr;
    }
    throw new AgpApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach AgriProfit server. Check your connection or try Demo Sandbox.',
      isNetwork: true,
    });
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errObj = payload?.error || {};
    throw new AgpApiError({
      status: response.status,
      code: errObj.code || `HTTP_${response.status}`,
      message:
        errObj.message ||
        (response.status === 404
          ? 'Requested endpoint or resource was not found'
          : `Request failed with status ${response.status}`),
      fields: errObj.fields || null,
    });
  }

  if (!payload || typeof payload !== 'object') {
    return null;
  }

  if (preserveEnvelope || payload.meta !== undefined) {
    return {
      data: payload.data,
      meta: payload.meta,
    };
  }

  return payload.data;
}
