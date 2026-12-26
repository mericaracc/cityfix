// People can switch languages, read translated field limits and keep their choice.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { getPublicAlerts, getWeather } from '../api'
import NavBar from '../components/NavBar'
import ReportDetails from '../components/ReportDetails'
import { ToastProvider } from '../components/Toast'
import { LanguageProvider } from './LanguageProvider'

vi.mock('../api', () => ({
  getPublicAlerts: vi.fn().mockResolvedValue([]),
  getWeather: vi.fn().mockResolvedValue(null),
}))

const auth = vi.hoisted(() => ({ useAuth: vi.fn((): { user: { role: string; name: string } | null } => ({ user: null })) }))
vi.mock('../auth/AuthContext', () => auth)

function showPage() {
  render(
    <MemoryRouter>
      <LanguageProvider>
        <ToastProvider>
          <NavBar />
          <ReportDetails details={{ title: '', description: '' }} attempted onChange={() => {}} />
        </ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
}

test('staff have one dashboard link and no resident report action', () => {
  auth.useAuth.mockReturnValue({ user: { name: 'Lejla', role: 'admin' } })
  try {
    showPage()
    expect(document.querySelectorAll('header a[href="/admin"]')).toHaveLength(1)
    expect(document.querySelector('header a[href="/report"]')).toBeNull()
  } finally {
    auth.useAuth.mockReturnValue({ user: null })
  }
})

test('BS translates the navigation and saves the document language', () => {
  showPage()
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  expect(screen.getByRole('button', { name: /Bosanski/, pressed: true })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Prijavi problem' })).toBeTruthy()
  expect(document.documentElement.lang).toBe('bs')
  expect(localStorage.getItem('cityfix.language')).toBe('bs')
})

test('resizing moves the single report link into the mobile menu and back', () => {
  const viewport = Object.assign(new EventTarget(), { matches: false })
  vi.spyOn(window, 'matchMedia').mockReturnValueOnce(viewport as MediaQueryList)
  showPage()
  const menu = screen.getByRole('navigation')
  const report = () => screen.getByRole('link', { name: 'Report a problem' })
  expect(menu.contains(report())).toBe(false)
  for (const mobile of [true, false]) {
    viewport.matches = mobile
    act(() => { viewport.dispatchEvent(new Event('change')) })
    expect(menu.contains(report())).toBe(mobile)
    expect(report().getAttribute('href')).toBe('/report')
  }
})

test('the weather ticker has no separate pause button in either language', () => {
  showPage()
  expect(screen.queryByRole('button', { name: /weather ticker/i })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  expect(screen.queryByRole('button', { name: /vremensku traku/i })).toBeNull()
})

test('the Sarajevo clock advances and the ticker retries after ten minutes in Bosnian', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-20T12:00:00Z'))
  vi.mocked(getWeather).mockRejectedValueOnce(new Error('Network failure'))
  vi.mocked(getWeather).mockResolvedValueOnce({
    location: 'Sarajevo',
    current: {
      temperature: -1, feelsLike: -4, humidity: 82, precipitation: 0.4,
      snowfall: 0.2, windSpeed: 12,
    },
    icyRisk: true,
  })
  await act(async () => showPage())
  expect(screen.getByText(/Sarajevo 13:00:00/)).toBeTruthy()
  const strip = screen.getByRole('region', { name: /Weather · Focus/ })
  expect(strip.tabIndex).toBe(0)
  strip.focus()
  expect(document.activeElement).toBe(strip)
  expect(screen.getAllByText('Weather unavailable')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  expect(screen.getAllByText('Vremenski podaci nisu dostupni')).toHaveLength(2)
  act(() => vi.advanceTimersByTime(599_000))
  expect(getWeather).toHaveBeenCalledTimes(1)
  await act(async () => { vi.advanceTimersByTime(1000) })
  expect(getWeather).toHaveBeenCalledTimes(2)
  expect(screen.getByText(/Sarajevo 13:10:00/)).toBeTruthy()
  expect(screen.getAllByText('Rizik od poledice: moguć')).toHaveLength(2)
  vi.useRealTimers()
})

test('validation fills in the translated field name and both length limits', () => {
  showPage()
  expect(screen.getByText('Title must be 5–80 characters.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  expect(screen.getByText('Naslov mora imati od 5 do 80 znakova.')).toBeTruthy()
  expect(screen.getByText('Opis mora imati od 10 do 1000 znakova.')).toBeTruthy()
})

test('a returning Bosnian reader can switch back to English', () => {
  localStorage.setItem('cityfix.language', 'bs')
  showPage()
  expect(screen.getByRole('navigation', { name: 'Glavna navigacija' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /English/ }))
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
  expect(localStorage.getItem('cityfix.language')).toBe('en')
  expect(document.documentElement.lang).toBe('en')
})

test('guest bell shows public messages and remembers opening them locally', async () => {
  vi.mocked(getPublicAlerts).mockResolvedValue([{
    id: 'a1', title: 'Alert', status: 'alert', note: 'Tram update', at: new Date().toISOString(), code: '', read: false,
  }])
  showPage()
  fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))
  expect(await screen.findByText('Tram update')).toBeTruthy()
  expect(screen.getByText('New notification')).toBeTruthy()
  await screen.findByRole('button', { name: 'Notifications, 0 unread' })
  expect(localStorage.getItem('cityfix.publicAlerts.read')).toBe('["a1"]')
  // The bell remounts in the new language, so open it again.
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  fireEvent.click(await screen.findByRole('button', { name: 'Obavijesti, nepročitano: 0' }))
  expect(await screen.findByText('Obavijest')).toBeTruthy()
  expect(screen.queryByText('Nova obavijest')).toBeNull()
})
