import type { CategoryInfo } from '../categories'
import { useT } from '../i18n/useLanguage'
import styles from './CategoryChip.module.css'

type CategoryIconProps = { category: CategoryInfo }

export function CategoryIcon({ category }: CategoryIconProps) {
  return (
    <svg
      className={styles.icon}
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
      className={styles.chip}
      data-tone={category.tone}
    >
      <CategoryIcon category={category} />
      <span className={styles.label}>{t(category.label)}</span>
    </button>
  )
}
