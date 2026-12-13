import type { Category } from './types'

export type CategoryInfo = { label: string; tone: 'coral' | 'cyan' | 'lime' | 'violet'; glyph: string }

// Each glyph is a 24 × 24 SVG path shared by chips, cards and map pins.
export const categories: Record<Category, CategoryInfo> = {
  roads: {
    label: 'Roads',
    tone: 'coral',
    glyph: 'M7 3 1 21M17 3l6 18M12 3v3m0 4v3m0 4v4',
  },
  garbage: {
    label: 'Garbage',
    tone: 'cyan',
    glyph: 'M2 6h20M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 6l1 14q0 2 2 2h10q2 0 2-2l1-14M10 11v6m4-6v6',
  },
  streetlights: {
    label: 'Streetlights',
    tone: 'lime',
    glyph: 'M4 22h6M7 22V8a6 6 0 0 1 6-6h2q3 0 3 3M14 7l2-2h4l2 2z',
  },
  accessibility: {
    label: 'Accessibility',
    tone: 'violet',
    glyph: 'M10 3a1.4 1.4 0 1 1-2.8 0A1.4 1.4 0 1 1 10 3ZM9 7l1 6h7l3 6 2-1M10 9h5M6 10a6.5 6.5 0 1 0 9.5 8',
  },
}

export const categoryKeys = Object.keys(categories) as Category[]
