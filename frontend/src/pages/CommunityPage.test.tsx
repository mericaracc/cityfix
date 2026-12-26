import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { getCivic, updateCivic } from '../api'
import { LanguageProvider } from '../i18n/LanguageProvider'
import CommunityPage from './CommunityPage'

vi.mock('../api')
vi.mock('../map/BaseMap', () => ({ default: () => null }))
vi.mock('maplibre-gl', () => ({ Marker: class {} }))
let role = 'resident'
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: { role } }) }))

const totals = { trees: 3, sites: 1, parks: 1, hours: 6, kg: 12 }
const today = '2026-12-20'
const snapshot = {
  today, impact: { ...totals, completed: 1 },
  events: [{ ...totals, day: today, title: 'Cleanup', meeting: 'Gate', id: 12,
    lat: 43.85, lng: 18.4, participants: 1, joined: 0, finished: 0 }],
  places: [{ id: 2, name: 'Gate', lat: 43.85, lng: 18.4, kind: 'Ramp', sample: 1,
    working: null, unavailable: null, mine: null, latest: null }],
}

beforeEach(() => {
  vi.mocked(getCivic).mockResolvedValue(snapshot)
  vi.mocked(updateCivic).mockResolvedValue(undefined)
})
function show(as: string) {
  role = as
  render(<MemoryRouter><LanguageProvider><CommunityPage /></LanguageProvider></MemoryRouter>)
}

test('residents can join, see impact and update facilities without WebGL', async () => {
  show('resident')
  fireEvent.click(await screen.findByText('Join event'))
  await screen.findByText('Changes saved')
  expect(updateCivic).toHaveBeenCalledWith('events/12/join', { join: true })
  expect(screen.getByText('Waste collected (kg)').nextElementSibling?.textContent).toBe('12')
  expect(screen.queryByText('Record results')).toBeNull()
  fireEvent.click(screen.getByText('Out of service'))
  await waitFor(() => expect(updateCivic).toHaveBeenCalledWith('places/2', { available: false }))
  fireEvent.change(screen.getByLabelText('Facility type'), { target: { value: 'Lift' } })
  expect(screen.queryByText('Out of service')).toBeNull()
})

test('today is open and past events appear separately, newest first', async () => {
  const event = snapshot.events[0]
  vi.mocked(getCivic).mockResolvedValueOnce({
    ...snapshot, events: [
      { ...event, id: 1, day: '2026-12-18', title: 'Earlier' },
      event,
      { ...event, id: 2, day: '2026-12-19', title: 'Finished', finished: 1 },
    ],
  })
  show('resident')
  await screen.findByText('Past events')
  expect(screen.getAllByRole('article').slice(0, 3).map(card => card.querySelector('h3')?.textContent))
    .toEqual(['Cleanup', 'Finished', 'Earlier'])
  expect(screen.getAllByText('Join event')).toHaveLength(1)
})

test('staff submit measured results and cannot join as volunteers', async () => {
  show('admin')
  fireEvent.click(await screen.findByText('Record results'))
  expect(screen.queryByText('Join event')).toBeNull()
  fireEvent.change(screen.getByLabelText('Trees planted'), { target: { value: '13' } })
  fireEvent.click(screen.getByText('Complete event'))
  await screen.findByText('Changes saved')
  expect(updateCivic).toHaveBeenCalledWith('events/12/finish', { trees: 13, kg: 0, sites: 0, parks: 0, hours: 0 })
})

test('completed sample results are identified as demo data', async () => {
  vi.mocked(getCivic).mockResolvedValueOnce({
    ...snapshot, events: [{ ...snapshot.events[0], title: '[Demo] Park cleanup', finished: 1 }],
  })
  show('guest')
  expect(await screen.findByText('Totals include completed demo events.')).toBeTruthy()
})

test('staff can finish a past event but cannot record future or completed results', async () => {
  const event = snapshot.events[0]
  vi.mocked(getCivic).mockResolvedValueOnce({
    ...snapshot,
    events: [
      { ...event, day: '2026-12-19' },
      { ...event, id: 13, day: '2026-12-21' },
      { ...event, id: 14, finished: 1 },
    ],
  })
  show('admin')
  fireEvent.click(await screen.findByText('Record results'))
  fireEvent.click(screen.getByText('Complete event'))
  await screen.findByText('Changes saved')
  expect(updateCivic).toHaveBeenCalledWith('events/12/finish', { trees: 0, kg: 0, sites: 0, parks: 0, hours: 0 })
})
