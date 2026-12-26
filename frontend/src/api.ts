import { unavailable } from './errors'
import type {
  AdminSummary, Category, CityStatus, NewReport, Notification, PhotoAction, Point,
  PublicReport, PublicUser, ReportStats, Role, StatusChange, Support, WeatherData,
} from './types'

type Fields = Record<string, string | number>
export type RequestFields = Record<string, string | number | boolean>
type RequestBody = RequestFields | FormData
type PublicAlert = Pick<Notification, 'id' | 'note' | 'at'>
type Credentials = { email: string; password: string }
type ReportList = { reports: PublicReport[] }
type ReportResult = { report: PublicReport }

function requestLanguage() {
  try {
    const saved = localStorage.getItem('cityfix.language')
    if (saved === 'bs' || saved === 'en') return saved
  } catch {
    // The language switch still works when storage is blocked.
  }
  return document.documentElement.lang === 'bs' ? 'bs' : 'en'
}

async function request<T>(path: string, body?: RequestBody, method = body ? 'POST' : 'GET'): Promise<T> {
  // The browser adds the multipart boundary when it sends FormData.
  const headers: Record<string, string> = { 'Accept-Language': requestLanguage() }
  const json = body !== undefined && !(body instanceof FormData)
  if (json) headers['Content-Type'] = 'application/json'
  const response = await fetch('/api' + path, {
    credentials: 'include',
    method,
    headers,
    body: json ? JSON.stringify(body) : body,
  }).catch(() => { throw new Error(unavailable) })

  // A failed login is a form error. A session check handles its own result.
  if (response.status === 401 && path !== '/auth/login' && path !== '/auth/me') {
    window.dispatchEvent(new Event('cityfix:session-ended'))
  }

  // Logout has no response body. Other endpoints return JSON.
  const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => null)
  if (data === null) throw new Error(unavailable)
  if (!response.ok) {
    if (typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
      throw new Error(data.error)
    }
    throw new Error(unavailable)
  }
  return data as T
}

function withPhoto(fields: Fields, name: string, file: File | null) {
  if (!file) return fields
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, String(value))
  form.append(name, file)
  return form
}

export function register(details: Credentials & { name: string }) {
  return request<{ user: PublicUser }>('/auth/register', details)
}

export function login(credentials: Credentials & { portal: Role }) {
  return request<{ user: PublicUser }>('/auth/login', credentials)
}

export const logout = () => request<void>('/auth/logout', {})
export const getMe = () => request<{ user: PublicUser | null }>('/auth/me')
export const getSummary = () => request<AdminSummary>('/admin/summary')
export const getStatus = () => request<CityStatus>('/status')
export const getWeather = () => request<WeatherData>('/weather')
export const getFollows = () => request<{ names: string[] }>('/community/follows')
export const setFollow = (name: string, follow: boolean) =>
  request<{ names: string[] }>('/community/follows', { name, follow })

export type Rating = { stars: number; comment: string }
export const getRating = (code: string) =>
  request<{ rating: Rating | null }>('/community/ratings/' + code)
export const saveRating = (code: string, rating: Rating) =>
  request<{ rating: Rating }>('/community/ratings/' + code, rating)
export const getRatings = () =>
  request<{ ratings: (Rating & { code: string })[] }>('/community/ratings')

// The queue filters status tabs in the browser. Only the category is sent.
export function getAdminReports({ category }: { category?: Category | '' } = {}) {
  return request<ReportList>('/admin/reports' + (category ? '?category=' + encodeURIComponent(category) : ''))
}

export function updateReportStatus(code: string, { status, note, afterPhoto }: StatusChange) {
  const body = withPhoto({ status, note }, 'afterPhoto', afterPhoto)
  return request<ReportResult>('/admin/reports/' + encodeURIComponent(code), body, 'PATCH')
}

export function deleteOwnReport(code: string) {
  return request<void>('/reports/' + encodeURIComponent(code), undefined, 'DELETE')
}

export function deleteReport(code: string) {
  return request<void>('/admin/reports/' + encodeURIComponent(code), undefined, 'DELETE')
}

export function reviewPhoto(code: string, action: PhotoAction) {
  return request<ReportResult>('/admin/reports/' + encodeURIComponent(code) + '/photo', { action }, 'PATCH')
}

// The home page filters by category itself, so it always loads every report.
export const getReports = () => request<ReportList & { stats: ReportStats }>('/reports')

export function createReport({ photo, ...fields }: NewReport) {
  if (!fields.affectedGroups) delete fields.affectedGroups
  if (!fields.accessEffects) delete fields.accessEffects
  if (!fields.severity) delete fields.severity
  return request<ReportResult & { duplicate?: true }>('/reports', withPhoto(fields, 'photo', photo))
}

export const getMyReports = () => request<ReportList>('/reports/mine')
export const getReport = (code: string) => request<ReportResult>('/reports/' + encodeURIComponent(code))

export function getNearbyReports({ lat, lng }: Point, category: Category) {
  const query = new URLSearchParams({ lat: String(lat), lng: String(lng), category })
  return request<ReportList>('/reports/nearby?' + query)
}

export function setSupport(code: string, supported: boolean) {
  const path = '/reports/' + encodeURIComponent(code) + '/support'
  return request<Support>(path, undefined, supported ? 'POST' : 'DELETE')
}

export const sendAlert = (message: string) => request<{ sent: number }>('/admin/alert', { message })
export async function getPublicAlerts(): Promise<Notification[]> {
  const { alerts } = await request<{ alerts: PublicAlert[] }>('/notifications/public')
  return alerts.map(item => ({ ...item, code: '', title: 'Alert', status: 'alert', read: false }))
}

export const getNotifications = () => request<{ notifications: Notification[]; unread: number }>('/notifications')
export const markNotificationsRead = () => request<{ unread: number }>('/notifications/read', undefined, 'POST')

export function markStillBroken(code: string) {
  return request<ReportResult>('/reports/' + encodeURIComponent(code) + '/still-broken', undefined, 'POST')
}

export interface ActivityMetrics {
  sites: number
  kg: number
  trees: number
  parks: number
  hours: number
}

export interface Impact extends ActivityMetrics {
  completed: number
}

export interface Activity extends ActivityMetrics {
  id: number
  title: string
  meeting: string
  day: string
  lat: number | null
  lng: number | null
  participants: number
  joined: number
  finished: number
}

export type Facility = Point & {
  id: number; name: string; kind: string; sample: number
  working: number | null; unavailable: number | null; mine: number | null; latest: string | null
}
export function getCivic() {
  return request<{ events: Activity[]; impact: Impact; places: Facility[]; today: string }>('/civic')
}
export function updateCivic(path: string, fields: RequestFields) {
  return request<unknown>('/civic/' + path, fields)
}
