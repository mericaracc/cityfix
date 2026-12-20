import type { Category, Point, ReportText, ImpactChoices } from './types'
import { categories } from './categories'
import { insideSarajevo } from './neighborhoods'

export type Draft = {
  requestId: string
  pin: Point | null
  category: Category | ''
  impact?: ImpactChoices
  details: ReportText
  step: number
}

export function readDraft(id: string): Draft | null {
  try {
    const draft: Draft = JSON.parse(localStorage.getItem('cityfix.draft.' + id) || 'null')
    if (!draft || typeof draft.requestId !== 'string' || ![1, 2, 3, 4].includes(draft.step)) return null
    if (typeof draft.details?.title !== 'string' || typeof draft.details.description !== 'string') return null
    if (draft.pin && (!Number.isFinite(draft.pin.lat) || !Number.isFinite(draft.pin.lng) || !insideSarajevo(draft.pin))) return null
    if (draft.category !== '' && !Object.hasOwn(categories, draft.category)) return null
    if ((draft.step > 1 && !draft.pin) || (draft.step > 2 && !draft.category)) return null
    if (draft.impact && ['severity', 'affectedGroups', 'accessEffects'].some(key =>
      typeof (draft.impact?.[key as keyof ImpactChoices] ?? '') !== 'string')) return null
    return draft
  } catch {
    return null
  }
}

export function saveDraft(id: string, draft: Draft | null) {
  try {
    const key = 'cityfix.draft.' + id
    if (draft) localStorage.setItem(key, JSON.stringify(draft))
    else localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}
