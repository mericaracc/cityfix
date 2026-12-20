import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { getAlerts, saveAlert, type CityAlert } from '../api'
import { LanguageProvider } from '../i18n/LanguageProvider'
import AlertsPage, { CriticalAlerts } from './AlertsPage'

vi.mock('../api')
let role = 'resident'
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: { role } }) }))
const now = '2026-12-20T14:00'
const item: CityAlert = { id: 1, title: 'Centar trams', message: 'Service update', neighborhood: 'Centar',
  level: 'critical', starts: now, ends: '2026-12-20T18:00', state: 'active' }
const alerts: CityAlert[] = [item, { ...item, id: 2, neighborhood: '', level: 'info', title: 'City service' },
  { ...item, id: 3, state: 'archive', title: 'Past notice' }]

test('only active critical notices appear in the home banner', async () => {
  vi.mocked(getAlerts).mockResolvedValue({ alerts, now })
  render(<MemoryRouter><LanguageProvider><CriticalAlerts /></LanguageProvider></MemoryRouter>)
  expect((await screen.findByRole('link')).textContent).toContain('Centar trams')
  expect(screen.getByRole('link').textContent).toContain('(1)')
})

test('resident sees citywide notices for every area and can browse the archive', async () => {
  role = 'resident'
  vi.mocked(getAlerts).mockResolvedValue({ alerts, now })
  render(<LanguageProvider><AlertsPage /></LanguageProvider>)
  await screen.findByText(item.title)
  expect(screen.queryByText(/New alert/)).toBeNull()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Grbavica' } })
  expect(screen.queryByText(item.title)).toBeNull()
  expect(screen.getByText('City service')).toBeTruthy()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '' } })
  fireEvent.click(screen.getByText('Archive'))
  expect(screen.getByText('Past notice')).toBeTruthy()
})

test('staff can publish from the alert form', async () => {
  role = 'admin'
  vi.mocked(getAlerts).mockResolvedValue({ alerts: [], now })
  vi.mocked(saveAlert).mockResolvedValue({ id: 1 })
  render(<LanguageProvider><AlertsPage /></LanguageProvider>)
  await screen.findByText('No alerts in this section.')
  fireEvent.click(screen.getByText(/New alert/))
  for (const [label, value] of [['Title', item.title], ['Alert message', item.message], ['Ends (Sarajevo)', item.ends]]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  fireEvent.click(screen.getByText('Publish alert'))
  await screen.findByText('Changes saved')
  expect(saveAlert).toHaveBeenCalledWith(expect.objectContaining({ starts: now, ends: item.ends, neighborhood: '' }))
})
