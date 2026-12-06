// Every request to the CityFix API goes through this file.
// On failure each function throws an Error whose message is safe to show to users;
// `status` and `details` (field -> message) are attached when the server sends them.
import { STORAGE_KEYS } from './constants.js';

const NETWORK_ERROR = 'Could not reach the CityFix server. Check your connection and try again.';

// The sign-in token (SPEC v7). AuthContext saves it; every request below sends it.
// If storage is disabled (some private modes) the token cannot be kept, so the visitor stays signed out.
export function getSessionToken() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.session);
  } catch {
    return null;
  }
}

export function setSessionToken(token) {
  try {
    if (token) window.localStorage.setItem(STORAGE_KEYS.session, token);
    else window.localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // Storage disabled: see the note above.
  }
}

// AuthContext registers a function here so it can forget the user
// when the server no longer accepts the token (expired, or server restarted).
let onSessionExpired = () => {};
export function whenSessionExpires(callback) {
  onSessionExpired = callback;
}

async function request(path, options = {}) {
  const token = getSessionToken();
  // The one place that adds the Authorization header.
  const headers = token ? { ...options.headers, Authorization: `Bearer ${token}` } : options.headers;

  let response;
  try {
    response = await fetch(`/api${path}`, { ...options, headers });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  // A token was sent but refused: the session is dead, so sign out locally.
  if (response.status === 401 && token) {
    setSessionToken(null);
    onSessionExpired();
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

function sendJson(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

// Accounts (SPEC v7). login and register answer { token, user }.
export function login(credentials) {
  return request('/auth/login', sendJson('POST', credentials));
}

export function register(account) {
  return request('/auth/register', sendJson('POST', account));
}

export function getMe() {
  return request('/auth/me');
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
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

// Reports sent by the signed-in user, newest first.
export function getMyIssues() {
  return request('/issues/mine');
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
// as multipart form data (like a new report), otherwise as plain JSON. City staff only.
export function updateIssueStatus(id, update, afterPhoto = null) {
  const path = `/issues/${encodeURIComponent(id)}/status`;
  if (!afterPhoto) return request(path, sendJson('PATCH', update));

  const formData = new FormData();
  formData.append('status', update.status);
  if (update.note) formData.append('note', update.note);
  formData.append('afterPhoto', afterPhoto);
  return request(path, { method: 'PATCH', body: formData });
}

// City staff only.
export function deleteIssue(id) {
  return request(`/issues/${encodeURIComponent(id)}`, { method: 'DELETE' });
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
