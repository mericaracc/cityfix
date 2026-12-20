import { expect, test } from 'vitest'
import { readDraft, saveDraft, type Draft } from './draft'

test('drafts are isolated by account and discarded on request', () => {
  const draft: Draft = {
    requestId: crypto.randomUUID(), step: 3, category: 'icy_roads',
    pin: { lat: 43.85, lng: 18.39 }, details: { title: 'Ice near school', description: '' },
  }
  saveDraft('one', draft)
  expect(readDraft('one')).toEqual(draft)
  expect(readDraft('two')).toBeNull()
  saveDraft('one', null)
  expect(readDraft('one')).toBeNull()
})

test('an incomplete stored draft cannot skip location selection', () => {
  localStorage.setItem('cityfix.draft.one', '{"step":4,"category":"roads"}')
  expect(readDraft('one')).toBeNull()
})
