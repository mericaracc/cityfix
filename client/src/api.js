const unavailable = 'CityFix is unavailable. Please try again later.'

function requestLanguage() {
  try {
    const saved = localStorage.getItem('cityfix.language')
    if (saved === 'bs' || saved === 'en') return saved
  } catch {
    // The language switch still works when storage is blocked.
  }
  return document.documentElement.lang === 'bs' ? 'bs' : 'en'
}

async function request(path, body, method = body ? 'POST' : 'GET') {
  // The browser adds the multipart boundary when it sends FormData.
  const json = body && !(body instanceof FormData)
  const headers = { 'Accept-Language': requestLanguage() }
  if (json) headers['Content-Type'] = 'application/json'
  const response = await fetch('/api' + path, {
    credentials: 'include',
    method,
    headers,
    body: json ? JSON.stringify(body) : body,
  }).catch(() => { throw new Error(unavailable) })

  if (response.status === 204) return
  // A failed login is a form error. A session check handles its own result.
  if (response.status === 401 && path !== '/auth/login' && path !== '/auth/me') {
    window.dispatchEvent(new Event('cityfix:session-ended'))
  }
  const data = await response.json().catch(() => null)
  if (!data) throw new Error(unavailable)
  if (!response.ok) throw new Error(data.error)
  return data
}

function withPhoto(fields, name, file) {
  if (!file) return fields
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  form.append(name, file)
  return form
}

export const register = (details) => request('/auth/register', details)
export const login = (credentials) => request('/auth/login', credentials)
export const logout = () => request('/auth/logout', {})
export const getMe = () => request('/auth/me')
export const getSummary = () => request('/admin/summary')
export const getStatus = () => request('/status')

// The queue filters status tabs in the browser; only the category is sent.
export function getAdminReports({ category } = {}) {
  return request('/admin/reports' + (category ? '?category=' + encodeURIComponent(category) : ''))
}

export function updateReportStatus(code, { status, note, afterPhoto }) {
  const body = withPhoto({ status, note }, 'afterPhoto', afterPhoto)
  return request('/admin/reports/' + encodeURIComponent(code), body, 'PATCH')
}

export function reviewPhoto(code, action) {
  return request('/admin/reports/' + encodeURIComponent(code) + '/photo', { action }, 'PATCH')
}

// The home page filters by category itself, so it always loads every report.
export const getReports = () => request('/reports')

export function createReport({ photo, ...fields }) {
  return request('/reports', withPhoto(fields, 'photo', photo))
}

export const getMyReports = () => request('/reports/mine')
export const getReport = (code) => request('/reports/' + encodeURIComponent(code))

export function getNearbyReports({ lat, lng }, category) {
  const query = new URLSearchParams({ lat, lng, category })
  return request('/reports/nearby?' + query)
}

export function setSupport(code, supported) {
  const path = '/reports/' + encodeURIComponent(code) + '/support'
  return request(path, undefined, supported ? 'POST' : 'DELETE')
}

export const getNotifications = () => request('/notifications')
export const markNotificationsRead = () => request('/notifications/read', undefined, 'POST')

export function markStillBroken(code) {
  return request('/reports/' + encodeURIComponent(code) + '/still-broken', undefined, 'POST')
}
