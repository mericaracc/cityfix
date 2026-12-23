// People can find local reports without accents and locate places with no reports yet.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { getReports } from '../api'
import { ToastProvider } from '../components/Toast'
import { LanguageProvider } from '../i18n/LanguageProvider'
import HomePage from './HomePage'
import { makeReport } from '../test/fixtures'

vi.mock('../api')
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }))
vi.mock('../components/CityMap', () => ({
  default: ({ place }: { place: { name: string } | null }) => <span>{place?.name}</span>,
}))

const reports = [
  makeReport({
    id: '1', code: 'CF-ABC123', title: 'Rupa ispred ćevabdžinice', description: 'Pored škole u ulici.',
    neighborhood: 'Baščaršija', category: 'roads', status: 'open', supporters: 3, createdAt: '2026-03-02',
  }),
  makeReport({
    id: '2', code: 'CF-DEF456', title: 'Overflowing bin', description: 'Rubbish near the bridge.',
    neighborhood: 'Grbavica', category: 'garbage', status: 'fixed', supporters: 5, createdAt: '2026-03-01',
  }),
]

beforeEach(async () => {
  vi.mocked(getReports).mockResolvedValue({
    reports, stats: { total: 2, open: 1, inProgress: 0, fixed: 1, avgDaysToFix: 2 },
  })
  render(
    <MemoryRouter>
      <LanguageProvider>
        <ToastProvider><HomePage /></ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
  await screen.findByText('2 reports shown')
})

function search(value: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search reports' }), { target: { value } })
}

test.each(['  CEVABDzinice  ', 'skole', 'bascarsija'])('search for "%s" narrows the report list', query => {
  search(query)
  expect(screen.getByRole('link', { name: reports[0].title })).toBeTruthy()
  expect(screen.queryByRole('link', { name: reports[1].title })).toBeNull()
  expect(screen.getByText('1 report shown')).toBeTruthy()
})

test('a place without reports still appears on the map and in the empty message', async () => {
  search('ilidz')
  expect(screen.getByText('No reports in Ilidža yet.')).toBeTruthy()
  const map = screen.getByRole('region', { name: 'Sarajevo report map' })
  expect(await within(map).findByText('Ilidža')).toBeTruthy()
})

test('a category filter does not make a populated neighbourhood sound empty', () => {
  search('bascarsija')
  fireEvent.click(screen.getByRole('button', { name: 'Icy roads' }))
  expect(screen.getByText('No reports match.')).toBeTruthy()
  expect(screen.queryByText('No reports in Baščaršija yet.')).toBeNull()
})

test('clearing an empty search restores all reports and focuses the search box', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Roads' }))
  fireEvent.click(screen.getByRole('button', { name: /^Open/ }))
  search('bridge')
  expect(screen.getByText('No reports match.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  const input = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search reports' })
  expect(input.value).toBe('')
  expect(document.activeElement).toBe(input)
  expect(screen.getByText('2 reports shown')).toBeTruthy()
})

test('All resets only status and counts the filtered category', () => {
  const roads = screen.getByRole('button', { name: 'Roads' })
  fireEvent.click(roads)
  expect(screen.getByText('1 report shown')).toBeTruthy()
  const all = screen.getByRole('button', { name: /^All/ })
  expect(within(all).getByText('(1)')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /^Open/ }))
  expect(all.getAttribute('aria-pressed')).toBe('false')
  fireEvent.click(all)
  expect(screen.getByText('1 report shown')).toBeTruthy()
  expect(roads.getAttribute('aria-pressed')).toBe('true')
  expect(all.getAttribute('aria-pressed')).toBe('true')
})

test.each(['Roads', 'Garbage'])('Clear filters resets search and category after %s', name => {
  fireEvent.click(screen.getByRole('button', { name }))
  search(name === 'Roads' ? 'Rupa' : 'bin')
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(screen.getByText('2 reports shown')).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('')
})
