import type { PublicReport } from '../types'

// A complete report for tests; each test overrides only the fields it is about.
export function makeReport(fields: Partial<PublicReport> = {}): PublicReport {
  return {
    id: '1', code: 'CF-ABC123', title: 'Broken streetlight', description: 'The lamp by the bus stop is out.',
    category: 'streetlights', status: 'open', neighborhood: 'Skenderija', lat: 43.8556, lng: 18.4136,
    createdAt: '2026-03-01T10:00:00.000Z', history: [], supporters: 3, stillBroken: 0,
    photo: null, afterPhoto: null, ...fields,
  }
}
