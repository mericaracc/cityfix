// Citizens can tell which repair step is current, including skipped steps and reopenings.
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageProvider'
import ReportProgress from './ReportProgress'
import type { HistoryEntry } from '../types'

const received: HistoryEntry = { status: 'open', at: '2026-03-01T12:00:00', note: '' }
const started: HistoryEntry = { status: 'in_progress', at: '2026-03-02T12:00:00', note: '' }
const fixed: HistoryEntry = { status: 'fixed', at: '2026-03-03T12:00:00', note: '' }
const reopened: HistoryEntry = { status: 'open', at: '2026-03-04T12:00:00', note: '' }

function showProgress(history: HistoryEntry[]) {
  render(<LanguageProvider><ReportProgress history={history} /></LanguageProvider>)
  return within(screen.getByRole('listitem', { current: 'step' }))
}

test('the repair in progress shows dates only for reached steps', () => {
  const current = showProgress([received, started])
  const steps = screen.getAllByRole('listitem')
  expect(within(steps[0]).getByText('Received')).toBeTruthy()
  expect(within(steps[0]).getByText('01/03/2026')).toBeTruthy()
  expect(current.getByText('In progress')).toBeTruthy()
  expect(current.getByText('02/03/2026')).toBeTruthy()
  expect(within(steps[2]).getByText('Fixed')).toBeTruthy()
  expect(within(steps[2]).queryByRole('time')).toBeNull()
})

test('a direct fix leaves the skipped step undated', () => {
  const current = showProgress([received, fixed])
  expect(current.getByText('Fixed')).toBeTruthy()
  expect(current.getByText('03/03/2026')).toBeTruthy()
  const middle = within(screen.getAllByRole('listitem')[1])
  expect(middle.getByText('In progress')).toBeTruthy()
  expect(middle.queryByRole('time')).toBeNull()
})

test('reopening starts a new timeline without the old repair dates', () => {
  const current = showProgress([received, started, fixed, reopened])
  expect(current.getByText('Received')).toBeTruthy()
  expect(current.getByText('04/03/2026')).toBeTruthy()
  expect(screen.getByText('Reopened on 04/03/2026')).toBeTruthy()
  expect(screen.getAllByRole('time')).toHaveLength(1)
})
