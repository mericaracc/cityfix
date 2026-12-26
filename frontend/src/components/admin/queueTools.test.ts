import { expect, test } from 'vitest'
import { makeReport } from '../../test/fixtures'
import { priority, queueRows, reportCsv } from './queueTools'

const now = Date.parse('2026-03-02T10:00:00Z')

test('weather only boosts icy reports and resolved cases sort last', () => {
  const icy = makeReport({ category: 'icy_roads', supporters: 10 })
  expect(priority(icy, true, now).label).toBe('Critical')
  expect(priority(icy, false, now).score).toBe(20)
  expect(priority(makeReport(), true, now).score).toBe(0)
  expect(priority({ ...icy, status: 'fixed' }, true, now).score).toBe(-1)
})

test('CSV includes only the supplied rows and protects quoted text and formulas', () => {
  const csv = reportCsv([makeReport({ title: '=1+1,"ice"', neighborhood: 'Baščaršija' })], false, now)
  expect(csv.split('\r\n')).toHaveLength(2)
  expect(csv).toContain(`"'=1+1,""ice"""`)
  expect(csv).toContain('Baščaršija')
})

test('resident impact informs queue order and CSV without bypassing fixed status', () => {
  const ramp = makeReport({ category: 'accessibility', severity: 'high', accessEffects: 'blocked' })
  expect(priority(ramp, false, now).score).toBe(40)
  expect(reportCsv([ramp], false, now)).toContain('"High"')
  expect(priority({ ...ramp, severity: 'critical', accessEffects: 'blocked,fall' }, false, now).score).toBe(60)
  expect(priority({ ...ramp, status: 'fixed' }, false, now).score).toBe(-1)
})

test('switching priority off restores the original order, including ties', () => {
  const reports = [
    makeReport({ code: 'CF-111111' }),
    makeReport({ code: 'CF-222222' }),
    makeReport({ code: 'CF-333333', severity: 'critical' }),
  ]
  const ranked = queueRows(reports, true, false, now)
  expect(ranked.map(row => row.report.code)).toEqual(['CF-333333', 'CF-111111', 'CF-222222'])
  const original = queueRows(reports, false, false, now)
  expect(original.map(row => row.report.code)).toEqual(['CF-111111', 'CF-222222', 'CF-333333'])
})
