// People can switch languages, read translated field limits and keep their choice.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { getWeather } from '../api'
import NavBar from '../components/NavBar'
import ReportDetails from '../components/ReportDetails'
import { ToastProvider } from '../components/Toast'
import { LanguageProvider } from './LanguageProvider'

vi.mock('../api', () => ({
  getWeather: vi.fn().mockResolvedValue(null),
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: null }) }))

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

test('BS translates the navigation and saves the document language', () => {
  showPage()
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  expect(screen.getByRole('button', { name: /Bosanski/, pressed: true })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Prijavi problem' })).toBeTruthy()
  expect(document.documentElement.lang).toBe('bs')
  expect(localStorage.getItem('cityfix.language')).toBe('bs')
})

test('the weather ticker stays paused when switching languages and can resume', () => {
  showPage()
  const button = screen.getByRole('button', { name: 'Pause weather ticker' })
  fireEvent.click(button)
  expect(screen.getByRole('button', { name: 'Resume weather ticker' })).toBe(button)
  fireEvent.click(screen.getByRole('button', { name: /Bosanski/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Nastavi vremensku traku' }))
  expect(screen.getByRole('button', { name: 'Pauziraj vremensku traku' })).toBe(button)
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
