
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import NavBar from '../components/NavBar'
import ReportDetails from '../components/ReportDetails'
import { ToastProvider } from '../components/Toast'
import { LanguageProvider } from './LanguageProvider'

vi.mock('../api', () => ({
  getWeather: vi.fn().mockResolvedValue(null),
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}))

function showPage() {
  render(
    <MemoryRouter>
      <LanguageProvider>
        <ToastProvider>
          <NavBar />
          <ReportDetails
            details={{ title: '', description: '' }}
            attempted
            onChange={() => {}}
          />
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
