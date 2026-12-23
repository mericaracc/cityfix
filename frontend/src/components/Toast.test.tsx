// People can read and dismiss brief confirmations without losing keyboard focus.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { useT } from '../i18n/useLanguage'
import { ToastProvider } from './Toast'
import { useToast } from './useToast'

function Messages() {
  const t = useT()
  const showToast = useToast()
  return ['Support added', 'Support removed', 'Photo approved', 'Signed out'].map(text => (
    <button key={text} onClick={() => showToast(t(text))}>{t(text)}</button>
  ))
}

beforeEach(() => {
  render(
    <LanguageProvider>
      <ToastProvider><Messages /></ToastProvider>
    </LanguageProvider>,
  )
})

test('a message appears in the existing polite region without moving focus', () => {
  const status = screen.getByRole('status')
  expect(status.getAttribute('aria-live')).toBe('polite')
  const button = screen.getByRole('button', { name: 'Support added' })
  button.focus()
  fireEvent.click(button)
  expect(within(status).getByText('Support added')).toBeTruthy()
  expect(document.activeElement).toBe(button)
})

test('Close message dismisses the confirmation immediately', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Photo approved' }))
  fireEvent.click(screen.getByRole('button', { name: 'Close message' }))
  expect(screen.getByRole('status').textContent).toBe('')
})

test('each message disappears after its own four seconds', () => {
  vi.useFakeTimers()
  const messages = within(screen.getByRole('status'))
  fireEvent.click(screen.getByRole('button', { name: 'Support added' }))
  act(() => vi.advanceTimersByTime(2000))
  fireEvent.click(screen.getByRole('button', { name: 'Support removed' }))
  act(() => vi.advanceTimersByTime(1999))
  expect(messages.getByText('Support added')).toBeTruthy()
  act(() => vi.advanceTimersByTime(1))
  expect(messages.queryByText('Support added')).toBeNull()
  expect(messages.getByText('Support removed')).toBeTruthy()
  act(() => vi.advanceTimersByTime(2000))
  expect(messages.queryByText('Support removed')).toBeNull()
})

test('a fourth message replaces the oldest one', () => {
  const buttons = screen.getAllByRole('button')
  for (const button of buttons) fireEvent.click(button)
  const messages = within(screen.getByRole('status'))
  expect(messages.getAllByRole('button', { name: 'Close message' })).toHaveLength(3)
  expect(messages.queryByText('Support added')).toBeNull()
  expect(messages.getByText('Signed out')).toBeTruthy()
})
