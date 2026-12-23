// The first "still broken" vote is only saved; the message must not claim the city was told.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { markStillBroken } from '../api'
import { useAuth } from '../auth/AuthContext'
import { LanguageProvider } from '../i18n/LanguageProvider'
import StillBroken from './StillBroken'
import { makeReport } from '../test/fixtures'
import type { PublicReport } from '../types'

vi.mock('../api')
vi.mock('../auth/AuthContext')

function showPrompt(report: PublicReport) {
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'resident' }, loading: false } as ReturnType<typeof useAuth>)
  render(
    <MemoryRouter>
      <LanguageProvider><StillBroken report={report} onUpdate={() => {}} /></LanguageProvider>
    </MemoryRouter>,
  )
}

test('a saved first vote says one more neighbor is needed', () => {
  showPrompt(makeReport({ status: 'fixed', stillBroken: 1, stillBrokenByMe: true }))
  expect(screen.getByRole('status').textContent).toBe('Your vote is saved. If one more neighbor confirms, the report reopens.')
  expect(screen.queryByText(/we told the city/)).toBeNull()
})

test('the vote that reopens the report says the city was told', async () => {
  const fixed = makeReport({ status: 'fixed', stillBroken: 1 })
  vi.mocked(markStillBroken).mockResolvedValue({ report: { ...fixed, status: 'open' } })
  showPrompt(fixed)
  fireEvent.click(screen.getByRole('button', { name: "It's still broken" }))
  expect(await screen.findByText(/Thanks — we told the city/)).toBeTruthy()
})
