import type { Category, Point, ReportText } from '../types'
import { categories } from '../categories'
import { useT } from '../i18n/useLanguage'
import { neighborhoods } from '../neighborhoods'

// Match the server's nearest center, including pins placed directly on the map.
function nearestNeighborhood({ lat, lng }: Point) {
  let nearest
  let shortest = Infinity
  for (const [name, center] of Object.entries(neighborhoods)) {
    const meanLat = (lat + center.lat) / 2
    const east = (lng - center.lng) * Math.cos(meanLat * Math.PI / 180)
    const distance = Math.hypot(lat - center.lat, east)
    if (distance < shortest) {
      nearest = name
      shortest = distance
    }
  }
  return nearest
}

type ReportReviewProps = {
  pin: Point
  category: Category
  details: ReportText
  photo: File | null
  onEdit: (step: number) => void
  disabled: boolean
}

export default function ReportReview({ pin, category, details, photo, onEdit, disabled }: ReportReviewProps) {
  const t = useT()
  const location = `${nearestNeighborhood(pin)} (${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)})`
  const rows = [
    { label: 'Location', value: location, edit: 'Edit location', step: 1 },
    { label: 'Category', value: t(categories[category].label), edit: 'Edit category', step: 2 },
    { label: 'Title', value: details.title.trim(), edit: 'Edit title', step: 3 },
    { label: 'Description', value: details.description.trim(), edit: 'Edit description', step: 3 },
    { label: 'Photo', value: photo?.name || t('No photo'), edit: 'Edit photo', step: 4 },
  ]

  return (
    <dl className="divide-y divide-edge rounded-xl border border-edge bg-night/50 px-4">
      {rows.map(({ label, value, edit, step }) => (
        <div key={label} className="py-3">
          <dt className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            {t(label)}
            <button type="button" className="text-link py-1" aria-label={t(edit)}
              disabled={disabled} onClick={() => onEdit(step)}>
              {t('Edit')}
            </button>
          </dt>
          <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
