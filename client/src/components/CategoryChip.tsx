import type { CategoryInfo } from '../categories'
import { useT } from '../i18n/useLanguage'
type CategoryIconProps = { category: CategoryInfo }

export function CategoryIcon({ category }: CategoryIconProps) {
  return (
    <svg
      className="h-[1.4em] w-[1.4em] shrink-0"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={category.glyph} />
    </svg>
  )
}

type CategoryChipProps = CategoryIconProps & { active: boolean; onClick: () => void }

export default function CategoryChip({ category, active, onClick }: CategoryChipProps) {
  const t = useT()
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`category-chip ${category.color}`}
    >
      <CategoryIcon category={category} />
      <span className="font-semibold text-strong">{t(category.label)}</span>
    </button>
  )
}
