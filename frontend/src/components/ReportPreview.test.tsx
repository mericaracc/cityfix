// A pin opens a card with the report's photo, details link and Me too.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { setSupport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { LanguageProvider } from '../i18n/LanguageProvider'
import ReportPreview from './ReportPreview'
import { ToastProvider } from './Toast'
import { makeReport } from '../test/fixtures'
import type { PublicReport } from '../types'

vi.mock('../api')
vi.mock('../auth/AuthContext')

function showPreview(report: PublicReport, onClose = () => {}, onSupportChange = () => {}) {
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'resident' } } as ReturnType<typeof useAuth>)
  render(
    <MemoryRouter>
      <LanguageProvider>
        <ToastProvider>
          <ReportPreview report={report} onClose={onClose} onSupportChange={onSupportChange} />
        </ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
}

test('the card shows the repair photo of a fixed report, its details link and moves focus to its title', () => {
  const onClose = vi.fn()
  showPreview(makeReport({ status: 'fixed', photo: '/uploads/before.jpg', afterPhoto: '/uploads/after.jpg' }), onClose)
  expect(screen.getByRole('img', { name: 'Photo of: Broken streetlight' }).getAttribute('src')).toBe('/uploads/after.jpg')
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Broken streetlight' }))
  expect(screen.getByRole('link', { name: /^View details/ }).getAttribute('href')).toBe('/track/CF-ABC123')
  fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
  expect(onClose).toHaveBeenCalledOnce()
})

test('an unfixed report shows the resident photo, and a report without photos shows none', () => {
  showPreview(makeReport({ photo: '/uploads/before.jpg', afterPhoto: '/uploads/after.jpg' }))
  expect(screen.getByRole('img').getAttribute('src')).toBe('/uploads/before.jpg')
  document.body.innerHTML = ''
  showPreview(makeReport())
  expect(screen.queryByRole('img')).toBeNull()
})

test('Me too on the card reports the new count to the page', async () => {
  vi.mocked(setSupport).mockResolvedValueOnce({ supporters: 4, supportedByMe: true })
  const onSupportChange = vi.fn()
  showPreview(makeReport(), undefined, onSupportChange)
  fireEvent.click(screen.getByRole('button', { name: /Me too \+3/ }))
  await vi.waitFor(() => expect(onSupportChange).toHaveBeenCalledWith('CF-ABC123', { supporters: 4, supportedByMe: true }))
})

test('Escape closes the preview and returns focus to the button that opened it', () => {
  const opener = document.createElement('button')
  document.body.append(opener)
  opener.focus()
  const close = vi.fn()
  showPreview(makeReport(), close)
  fireEvent.keyDown(screen.getByRole('heading'), { key: 'Escape' })
  expect(close).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(opener)
  opener.remove()
})
