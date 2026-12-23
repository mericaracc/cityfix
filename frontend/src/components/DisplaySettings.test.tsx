// Readers can combine display preferences and reopen the panel without losing them.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageProvider'
import DisplaySettings from './DisplaySettings'

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function openSettings() {
  const view = render(
    <MemoryRouter>
      <LanguageProvider><DisplaySettings /></LanguageProvider>
    </MemoryRouter>,
  )
  click('Display settings')
  return view
}

function expectSelected(...names: string[]) {
  for (const name of names) {
    expect(screen.getByRole('button', { name, pressed: true })).toBeTruthy()
  }
}

test('the first visit starts with normal text, standard contrast and a dark theme', () => {
  openSettings()
  expectSelected('Normal', 'Standard', 'Dark')
})

test('light theme, high contrast and larger text apply together and are saved', () => {
  const view = openSettings()
  click('Light')
  click('High')
  click('Extra large')
  expect(JSON.parse(localStorage.getItem('cityfix-display') ?? '{}')).toEqual({
    theme: 'light', contrast: 'high', scale: 3,
  })

  // A fresh panel reads the settings applied to the document, even without storage.
  view.unmount()
  localStorage.removeItem('cityfix-display')
  openSettings()
  expectSelected('Light', 'High', 'Extra large')
})

test('switching back to dark and standard contrast keeps the chosen text size', () => {
  const view = openSettings()
  click('Large')
  click('High')
  click('Light')
  click('Dark')
  click('Standard')
  expect(JSON.parse(localStorage.getItem('cityfix-display') ?? '{}')).toEqual({
    theme: 'dark', contrast: 'standard', scale: 2,
  })
  view.unmount()
  openSettings()
  expectSelected('Dark', 'Standard', 'Large')
})

test('Escape closes the panel and restores focus to the display button', () => {
  openSettings()
  const option = screen.getByRole('button', { name: 'Light' })
  option.focus()
  fireEvent.keyDown(option, { key: 'Escape' })
  expect(screen.queryByRole('region', { name: 'Display settings' })).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Display settings', expanded: false }))
})
