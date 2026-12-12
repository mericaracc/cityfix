// Residents can support a neighbour's report and see whether the change succeeded.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { setSupport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { LanguageProvider } from '../i18n/LanguageProvider'
import MeTooButton from './MeTooButton'
import { ToastProvider } from './Toast'

vi.mock('../api')
vi.mock('../auth/AuthContext')

const report = { code: 'CF-ABC123', title: 'Broken streetlight', supporters: 3 }

function showSupport(user, details = report) {
  useAuth.mockReturnValue({ user })
  render(
    <MemoryRouter initialEntries={['/track/CF-ABC123']}>
      <LanguageProvider>
        <ToastProvider><MeTooButton report={details} /></ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
}

test('guests get a sign-in link that returns to this report', () => {
  showSupport(null)
  const link = screen.getByRole('link', { name: /Sign in to support Broken streetlight/ })
  expect(new URL(link.href).searchParams.get('next')).toBe('/track/CF-ABC123')
  expect(link.pathname).toBe('/signin')
})

test('authors see their count without an active Me too button', () => {
  showSupport({ role: 'resident' }, { ...report, isMine: true })
  expect(screen.queryByRole('button', { name: /Me too/ })).toBeNull()
  expect(screen.getByRole('button', { name: /Your report \+3/ }).disabled).toBe(true)
})

test('a failed request restores the previous count and pressed state', async () => {
  setSupport.mockRejectedValueOnce(new Error('New accounts can do this 24 hours after signing up'))
  showSupport({ role: 'resident' })
  fireEvent.click(screen.getByRole('button', { name: /Me too \+3/, pressed: false }))
  expect(screen.getByRole('button', { name: /Me too \+4/, pressed: true }).disabled).toBe(true)
  expect((await screen.findByRole('alert')).textContent).toContain('24 hours')
  expect(screen.getByRole('button', { name: /Me too \+3/, pressed: false }).disabled).toBe(false)
  expect(screen.getByRole('status').textContent).toBe('')
})

test('adding support announces success and uses the latest count from the city', async () => {
  setSupport.mockResolvedValueOnce({ supporters: 5, supportedByMe: true })
  showSupport({ role: 'resident' })
  fireEvent.click(screen.getByRole('button', { name: /Me too/ }))
  expect(setSupport).toHaveBeenCalledWith(report.code, true)
  expect(await screen.findByText('Support added')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Me too \+5/, pressed: true })).toBeTruthy()
})

test('removing support unpresses the button and confirms the change', async () => {
  setSupport.mockResolvedValueOnce({ supporters: 2, supportedByMe: false })
  showSupport({ role: 'resident' }, { ...report, supportedByMe: true })
  fireEvent.click(screen.getByRole('button', { name: /Me too/, pressed: true }))
  expect(setSupport).toHaveBeenCalledWith(report.code, false)
  expect(await screen.findByText('Support removed')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Me too \+2/, pressed: false })).toBeTruthy()
})
