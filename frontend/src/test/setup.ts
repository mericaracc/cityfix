import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Node 25 exposes its own localStorage even without a backing file.
// Vitest's jsdom environment exposes the jsdom instance as a global.
const { jsdom } = globalThis as unknown as { jsdom: { window: Window } }
vi.stubGlobal('localStorage', jsdom.window.localStorage)
// jsdom has no media queries; every query answers "no" (dark theme, motion allowed).
window.matchMedia ??= () => Object.assign(new EventTarget(), { matches: false }) as MediaQueryList
// jsdom exposes scrollTo but only reports a "not implemented" error.
window.scrollTo = vi.fn()

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('class')
  vi.clearAllMocks()
  vi.useRealTimers()
})
