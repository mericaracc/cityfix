// Staff confirm before a report is deleted, and can cancel or see why it failed.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { LanguageProvider } from '../../i18n/LanguageProvider'
import AdminReportRow from './AdminReportRow'
import { makeReport } from '../../test/fixtures'

function showRow(onDelete: () => Promise<void>) {
  render(
    <MemoryRouter>
      <LanguageProvider>
        <ul>
          <AdminReportRow report={makeReport()} editing={false} updated={false} saving={false}
            onToggle={() => {}} onSave={async () => {}} onDelete={onDelete} />
        </ul>
      </LanguageProvider>
    </MemoryRouter>,
  )
}

test('Delete asks first, and Cancel returns focus without deleting', () => {
  const onDelete = vi.fn(async () => {})
  showRow(onDelete)
  const remove = screen.getByRole('button', { name: /^Delete/ })
  fireEvent.click(remove)
  expect(screen.getByText('Delete this report? This cannot be undone.')).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Yes, delete' }))
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByText('Delete this report? This cannot be undone.')).toBeNull()
  expect(document.activeElement).toBe(remove)
  expect(onDelete).not.toHaveBeenCalled()
})

test('a failed delete keeps the question open with the error', async () => {
  showRow(() => Promise.reject(new Error('No report with this tracking code')))
  fireEvent.click(screen.getByRole('button', { name: /^Delete/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
  expect((await screen.findByRole('alert')).textContent).toBe('No report with this tracking code')
  expect(screen.getByText('Delete this report? This cannot be undone.')).toBeTruthy()
})
