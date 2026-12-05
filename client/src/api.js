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

export function updateIssueStatus(id, update, adminToken) {
  return request(
    `/issues/${encodeURIComponent(id)}/status`,
    sendJson('PATCH', update, { 'x-admin-token': adminToken })
  );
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
