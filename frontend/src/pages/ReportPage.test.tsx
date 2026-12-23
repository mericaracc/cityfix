// Residents can correct mistakes, review their report and submit it once.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { createReport, getMyReports, getNearbyReports } from '../api'
import { ToastProvider } from '../components/Toast'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { useLanguage, useT } from '../i18n/useLanguage'
import App from '../App'
import ReportPage from './ReportPage'
import type { Point } from '../types'
import { makeReport } from '../test/fixtures'

vi.mock('../api')
vi.mock('../components/NavBar', () => ({
  default: function NavBar() {
    const { setLanguage } = useLanguage()
    return <button onClick={() => setLanguage('bs')}>BS</button>
  },
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: { role: 'resident' } }) }))

const pin = { lat: 43.8556, lng: 18.4136 }
vi.mock('../components/LocationPicker', () => ({
  default: function LocationPicker({ onChange, error }: {
    onChange: (pin: Point | null, error: string) => void
    error: string | false
  }) {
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
  vi.mocked(getNearbyReports).mockResolvedValue({ reports: [] })
  vi.mocked(getMyReports).mockResolvedValue({ reports: [] })
  render(
    <MemoryRouter initialEntries={['/report']}>
      <LanguageProvider>
        <ToastProvider><ReportPage /></ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
})

function click(name: string) {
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

test('switching language keeps the report step, location, category and text', async () => {
  cleanup()
  render(
    <MemoryRouter initialEntries={['/report']}>
      <LanguageProvider>
        <ToastProvider><App /></ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('button', { name: 'Skenderija' })
  fillDetails()
  click('BS')
  expect(screen.getByRole('progressbar', { name: 'Korak 3 od 4' })).toBeTruthy()
  expect(screen.getByDisplayValue(title)).toBeTruthy()
  expect(screen.getByDisplayValue(description)).toBeTruthy()
  click('Dalje')
  expect(await screen.findByText(/Skenderija/)).toBeTruthy()
  expect(screen.getByText('Ceste')).toBeTruthy()
})

test('nearby reports owned by the resident do not prompt self-support', async () => {
  vi.mocked(getNearbyReports).mockResolvedValue({ reports: [makeReport({ isMine: true })] })
  chooseLocation()
  click('Roads')
  expect(await screen.findByText('You have already reported a similar problem nearby.')).toBeTruthy()
  expect(screen.queryByText(/select “Me too”/)).toBeNull()
})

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
  expect(screen.getByLabelText<HTMLInputElement>('Title').value).toBe(title)
  expect(screen.getByLabelText<HTMLTextAreaElement>('Description').value).toBe(description)
})

test('Enter in the title advances to review without sending the report', () => {
  fillDetails()
  const input = screen.getByLabelText<HTMLInputElement>('Title')
  expect(input.type).toBe('text')
  // jsdom does not perform the browser's implicit submit after Enter.
  if (fireEvent.keyDown(input, { key: 'Enter' })) fireEvent.submit(input.form!)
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
  vi.mocked(createReport).mockResolvedValueOnce({ report: makeReport({ code: 'CF-ABC123' }) })
  fillDetails()
  click('Next')
  click('Submit report')
  const sending = screen.getByRole<HTMLButtonElement>('button', { name: 'Sending…' })
  expect(sending.disabled).toBe(true)
  fireEvent.click(sending)
  const link = await screen.findByRole('link', { name: 'View your report' })
  expect(link.getAttribute('href')).toBe('/track/CF-ABC123')
  expect(createReport).toHaveBeenCalledTimes(1)
  expect(createReport).toHaveBeenCalledWith({
    ...pin, category: 'roads', title, description, photo: null, requestId: expect.any(String),
  })
})

test('retrying from review after an error reuses the request ID', async () => {
  vi.mocked(createReport).mockRejectedValueOnce(new Error('CityFix is unavailable. Please try again later.'))
  vi.mocked(createReport).mockResolvedValueOnce({ report: makeReport({ code: 'CF-ABC123' }) })
  fillDetails()
  click('Next')
  click('Submit report')
  expect((await screen.findByRole('alert')).textContent).toContain('CityFix is unavailable')
  click('Submit report')
  expect(await screen.findByText('CF-ABC123')).toBeTruthy()
  const firstReport = vi.mocked(createReport).mock.calls[0][0]
  expect(firstReport.requestId).toBeTruthy()
  expect(createReport).toHaveBeenNthCalledWith(2, firstReport)
})

test('the report page lists the resident\'s newest three reports with their status', async () => {
  cleanup()
  const mine = ['Broken bench', 'Overflowing bin', 'Dark underpass', 'Loose railing']
    .map((title, index) => makeReport({ id: String(index), code: 'CF-MINE0' + index, title }))
  vi.mocked(getMyReports).mockResolvedValue({ reports: mine })
  render(
    <MemoryRouter initialEntries={['/report']}>
      <LanguageProvider>
        <ToastProvider><ReportPage /></ToastProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
  const list = await screen.findByRole('region', { name: 'Your reports' })
  const links = within(list).getAllByRole('link')
  expect(links.map((link) => link.textContent)).toEqual(['See all (4)', 'Broken bench', 'Overflowing bin', 'Dark underpass'])
  expect(links[1].getAttribute('href')).toBe('/track/CF-MINE00')
  expect(within(list).getAllByText('Open')).toHaveLength(3)
})

test('residents can review and submit several groups, barriers and one severity', async () => {
  vi.mocked(createReport).mockResolvedValueOnce({ report: makeReport({ code: 'CF-ABC123' }) })
  fillDetails()
  fireEvent.click(screen.getByLabelText('Older adults'))
  fireEvent.click(screen.getByLabelText('Children'))
  fireEvent.click(screen.getByLabelText('Detour required'))
  fireEvent.change(screen.getByLabelText('Problem severity'), { target: { value: 'high' } })
  click('Next')
  expect(screen.getByText(/Older adults, Children/)).toBeTruthy()
  expect(screen.getByText(/High — access blocked/)).toBeTruthy()
  click('Submit report')
  await screen.findByRole('link', { name: 'View your report' })
  expect(createReport).toHaveBeenCalledWith(expect.objectContaining({
    affectedGroups: 'older,children', accessEffects: 'detour', severity: 'high',
  }))
})

test('awareness suggests a category and never overwrites a saved selection', () => {
  function openSuggestion() {
    cleanup()
    render(<MemoryRouter initialEntries={['/report?category=streetlights']}>
      <LanguageProvider><ToastProvider><ReportPage /></ToastProvider></LanguageProvider>
    </MemoryRouter>)
  }
  openSuggestion()
  chooseLocation()
  expect(screen.getByRole('button', { name: 'Streetlights' }).getAttribute('aria-pressed')).toBe('true')
  click('Roads')
  openSuggestion()
  expect(screen.getByRole('button', { name: 'Roads' }).getAttribute('aria-pressed')).toBe('true')
})
