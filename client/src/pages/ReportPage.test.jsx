// Residents can correct mistakes, review their report and submit it once.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { createReport, getNearbyReports } from '../api'
import { ToastProvider } from '../components/Toast'
import { LanguageProvider, useT } from '../i18n/LanguageProvider'
import ReportPage from './ReportPage'

vi.mock('../api')
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: { role: 'resident' } }) }))

const pin = { lat: 43.8556, lng: 18.4136 }
vi.mock('../components/LocationPicker', () => ({
  default: function LocationPicker({ onChange, error }) {
    const t = useT()
    return (
      <>
        <button id="neighborhood" type="button" onClick={() => onChange(pin, '')}>Skenderija</button>
        {error && <p role="alert">{t(error)}</p>}
      </>
    )
  },
}))

beforeEach(() => {
  getNearbyReports.mockResolvedValue({ reports: [] })
  render(
    <MemoryRouter initialEntries={['/report']}>
      <LanguageProvider>
        <ToastProvider><ReportPage /></ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
})

function click(name) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function chooseLocation() {
  click('Skenderija')
  click('Next')
}

function chooseCategory() {
  chooseLocation()
  click('Roads')
  click('Next')
}

const title = 'Pothole by the bridge'
const description = 'The hole covers half the lane.'

function fillDetails() {
  chooseCategory()
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: title } })
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: description } })
}

test('Next without a pin announces the location error and focuses the picker', () => {
  click('Next')
  expect(screen.getByRole('alert').textContent).toBe('Pick a location inside Sarajevo')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Skenderija' }))
  expect(screen.getByRole('progressbar', { name: 'Step 1 of 4' })).toBeTruthy()
})

test('Next without a category focuses the first choice', () => {
  chooseLocation()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: '2. Choose a category' }))
  click('Next')
  expect(screen.getByRole('alert').textContent).toBe('Choose a category.')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Roads' }))
})

test('choosing a category checks for similar reports at the selected pin', async () => {
  chooseLocation()
  expect(getNearbyReports).not.toHaveBeenCalled()
  click('Roads')
  expect(getNearbyReports).toHaveBeenCalledWith(pin, 'roads')
  expect(await screen.findByText('No similar reports within 150 m.')).toBeTruthy()
})

test('Next focuses the first invalid text field until both fields are valid', () => {
  chooseCategory()
  click('Next')
  const input = screen.getByLabelText('Title')
  expect(document.activeElement).toBe(input)
  expect(screen.getByText('Title must be 5–80 characters.')).toBeTruthy()
  fireEvent.change(input, { target: { value: title } })
  click('Next')
  expect(document.activeElement).toBe(screen.getByLabelText('Description'))
  expect(screen.getByRole('alert').textContent).toBe('Description must be 10–1000 characters.')
})

test('Back keeps the pin, category and both text fields', () => {
  fillDetails()
  click('Back')
  click('Back')
  click('Next')
  expect(screen.getByRole('button', { name: 'Roads', pressed: true })).toBeTruthy()
  click('Next')
  expect(screen.getByLabelText('Title').value).toBe(title)
  expect(screen.getByLabelText('Description').value).toBe(description)
})

test('Enter in the title advances to review without sending the report', () => {
  fillDetails()
  const input = screen.getByLabelText('Title')
  expect(input.type).toBe('text')
  // jsdom does not perform the browser's implicit submit after Enter.
  if (fireEvent.keyDown(input, { key: 'Enter' })) fireEvent.submit(input.form)
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: '4. Photo and review' }))
  expect(createReport).not.toHaveBeenCalled()
})

test('Edit category jumps directly to step two and updates the review', () => {
  fillDetails()
  click('Next')
  expect(screen.getByText(/Skenderija/)).toBeTruthy()
  expect(screen.getByText(title)).toBeTruthy()
  click('Edit category')
  expect(screen.getByRole('listitem', { current: 'step' }).textContent).toContain('Category')
  click('Garbage')
  click('Next')
  click('Next')
  expect(screen.getByText('Garbage')).toBeTruthy()
  expect(screen.getByText(description)).toBeTruthy()
})

test('an invalid photo blocks submission and receives focus', () => {
  fillDetails()
  click('Next')
  const photo = screen.getByLabelText('Photo (optional)')
  fireEvent.change(photo, { target: { files: [new File(['text'], 'note.txt', { type: 'text/plain' })] } })
  click('Submit report')
  expect(screen.getByRole('alert').textContent).toBe('Photo must be a JPEG, PNG or WebP image up to 3 MB')
  expect(document.activeElement).toBe(photo)
  expect(createReport).not.toHaveBeenCalled()
})

test('a second click while sending creates only one report and shows its tracking link', async () => {
  createReport.mockResolvedValueOnce({ report: { code: 'CF-ABC123' } })
  fillDetails()
  click('Next')
  click('Submit report')
  const sending = screen.getByRole('button', { name: 'Sending…' })
  expect(sending.disabled).toBe(true)
  fireEvent.click(sending)
  const link = await screen.findByRole('link', { name: 'Track this report' })
  expect(link.getAttribute('href')).toBe('/track/CF-ABC123')
  expect(createReport).toHaveBeenCalledTimes(1)
  expect(createReport).toHaveBeenCalledWith({
    ...pin, category: 'roads', title, description, photo: null, requestId: expect.any(String),
  })
})

test('retrying from review after an error reuses the request ID', async () => {
  createReport.mockRejectedValueOnce(new Error('CityFix is unavailable. Please try again later.'))
  createReport.mockResolvedValueOnce({ report: { code: 'CF-ABC123' } })
  fillDetails()
  click('Next')
  click('Submit report')
  expect((await screen.findByRole('alert')).textContent).toContain('CityFix is unavailable')
  click('Submit report')
  expect(await screen.findByText('CF-ABC123')).toBeTruthy()
  const firstReport = createReport.mock.calls[0][0]
  expect(firstReport.requestId).toBeTruthy()
  expect(createReport).toHaveBeenNthCalledWith(2, firstReport)
})
