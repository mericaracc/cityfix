// Every request to the CityFix API goes through this file.
// On failure each function throws an Error whose message is safe to show to users;
// `status` and `details` (field -> message) are attached when the server sends them.

const NETWORK_ERROR = 'Could not reach the CityFix server. Check your connection and try again.';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  if (response.status === 204) return null;

  // A proxy error page or empty body is not JSON; fall back to a generic message.
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(body?.error || `Request failed (status ${response.status}).`);
    error.status = response.status;
    error.details = body?.details;
    throw error;
  }
  return body;
}

function sendJson(method, body, headers = {}) {
  return {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  };
}

export function getIssues(filters = {}) {
  // Only send filters that have a value, so the URL stays clean.
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return request(`/issues${query ? `?${query}` : ''}`);
}

export function getIssue(id) {
  return request(`/issues/${encodeURIComponent(id)}`);
}

// Unfixed reports within `radius` metres of a map pin, nearest first, each with a `distance` in metres.
export function getNearbyIssues({ lat, lng }, radius = 150) {
  const params = new URLSearchParams({ lat, lng, radius });
  return request(`/issues/nearby?${params}`);
}

export function trackIssue(code) {
  return request(`/issues/track/${encodeURIComponent(code)}`);
}

// formData is a FormData object so the optional photo can be uploaded (multipart).
export function createIssue(formData) {
  return request('/issues', { method: 'POST', body: formData });
}

export function upvoteIssue(id) {
  return request(`/issues/${encodeURIComponent(id)}/upvote`, { method: 'POST' });
}

export function addComment(id, comment) {
  return request(`/issues/${encodeURIComponent(id)}/comments`, sendJson('POST', comment));
}

// `update` is { status, note? }. With an optional `afterPhoto` file the request is sent
// as multipart form data (like a new report), otherwise as plain JSON.
export function updateIssueStatus(id, update, adminToken, afterPhoto = null) {
  const path = `/issues/${encodeURIComponent(id)}/status`;
  const headers = { 'x-admin-token': adminToken };
  if (!afterPhoto) return request(path, sendJson('PATCH', update, headers));

  const formData = new FormData();
  formData.append('status', update.status);
  if (update.note) formData.append('note', update.note);
  formData.append('afterPhoto', afterPhoto);
  return request(path, { method: 'PATCH', headers, body: formData });
}

export function deleteIssue(id, adminToken) {
  return request(`/issues/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-token': adminToken },
  });
}

export function getStats() {
  return request('/stats');
}

// One row per district for the city status page: { district, unresolved, oldestUnresolvedDays, resolvedLast30Days, state }.
export function getDistrictStatus() {
  return request('/stats/districts');
}

// Open data downloads: plain links, the browser downloads the files itself.
export const EXPORT_URLS = { csv: '/api/export.csv', json: '/api/export.json' };
