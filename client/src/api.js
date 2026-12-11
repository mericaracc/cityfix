async function request(path, body) {
  const response = await fetch('/api' + path, {
    credentials: 'include',
    method: body ? 'POST' : 'GET',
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

export function getReports(category) {
  const query = category ? '?category=' + encodeURIComponent(category) : ''
  return request('/reports' + query)
}
