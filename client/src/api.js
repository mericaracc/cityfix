async function request(path, body, method = body ? 'POST' : 'GET') {
  const response = await fetch('/api' + path, {
    credentials: 'include',
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
  })

  if (response.status === 204) return
  const data = await response.json().catch(() => null)
  if (!data) throw new Error('CityFix is unavailable. Please try again later.')
  if (!response.ok) throw new Error(data.error)
  return data
}

export const register = (details) => request('/auth/register', details)
export const login = (credentials) => request('/auth/login', credentials)
export const logout = () => request('/auth/logout', {})
export const getMe = () => request('/auth/me')
export const getSummary = () => request('/admin/summary')
export const getHealth = () => request('/health')

export function getAdminReports({ status, category } = {}) {
  const query = new URLSearchParams()
  if (status) query.set('status', status)
  if (category) query.set('category', category)
  return request('/admin/reports' + (query.size ? '?' + query : ''))
}

export function updateReportStatus(code, { status, note }) {
  return request('/admin/reports/' + encodeURIComponent(code), { status, note }, 'PATCH')
}

export function getReports(category) {
  const query = category ? '?category=' + encodeURIComponent(category) : ''
  return request('/reports' + query)
}

export const createReport = (report) => request('/reports', report)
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
