import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { ToastProvider } from './Toast'
import { ReportMap } from './CityMap'
import { makeReport } from '../test/fixtures'
import { setSupport } from '../api'

vi.mock('../api')
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: { role: 'resident' } }) }))
vi.mock('../map/clusters', () => ({}))
vi.mock('../map/BaseMap', () => ({
  default: ({ children }: { children: (map: object) => React.ReactNode }) => children({ on: vi.fn(), off: vi.fn() }),
}))
vi.mock('../map/pins', () => ({
  addReportPin: (_map: unknown, _report: unknown, _t: unknown, open: () => void) => {
    const pin = document.createElement('button')
    pin.textContent = 'Pin'
    pin.onclick = open
    document.body.append(pin)
    return { remove: () => pin.remove() }
  },
}))

test('opening a tracking pin shows the photo, description and working support action', async () => {
  const report = makeReport({ title: 'West crossing', description: 'A broken ramp', photo: '/uploads/test.jpg', status: 'open' })
  const sync = vi.fn()
  const support = { supporters: 1, supportedByMe: true }
  vi.mocked(setSupport).mockResolvedValue(support)
  render(<MemoryRouter><LanguageProvider><ToastProvider>
    <ReportMap report={report} onSupportChange={sync} />
  </ToastProvider></LanguageProvider></MemoryRouter>)
  fireEvent.click(screen.getByText('Pin'))
  expect(screen.getByText('A broken ramp')).toBeTruthy()
  expect(screen.getByRole('img').getAttribute('src')).toBe(report.photo)
  fireEvent.click(screen.getByRole('button', { name: /Me too/ }))
  await screen.findByText('Support added')
  expect(sync).toHaveBeenCalledWith(report.code, support)
})
