import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageProvider'
import Awareness from './Awareness'
import { lessons } from './awarenessContent'

vi.mock('../useWeather', () => ({ default: () => ({ icyRisk: true, current: { temperature: -1 } }) }))

function show() {
  return render(<MemoryRouter><LanguageProvider><Awareness /></LanguageProvider></MemoryRouter>)
}

test('lessons and translations stay aligned', () => {
  const en = lessons(false)
  expect(new Set(en.map(card => card.topic)).size).toBe(6)
  expect(lessons(true).map(card => card.category)).toEqual(en.map(card => card.category))
})

test('weather highlights ice and each topic filters the cards', () => {
  show()
  expect(screen.getByText('Ice is possible')).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(12)
  fireEvent.click(screen.getByRole('button', { name: 'Winter safety' }))
  expect(screen.getAllByRole('article')).toHaveLength(2)
  expect(screen.getByRole('button', { name: /Read more · Ice at a crossing/ })).toBeTruthy()
})

test('topics remain accessible without a reading tracker', () => {
  show()
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Take action' })).toBeTruthy()
})
