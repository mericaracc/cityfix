import { randomUUID } from 'node:crypto'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Node 25 exposes its own localStorage even without a backing file.
vi.stubGlobal('localStorage', globalThis.jsdom.window.localStorage)
window.matchMedia ??= () => ({ matches: false })
window.crypto.randomUUID ??= randomUUID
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
