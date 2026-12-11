export function CategoryIcon({ category }) {
  return (
    <svg
      className="h-[1.65em] w-[1.65em] shrink-0"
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

export default function CategoryChip({ category, active, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`category-chip ${category.color}`}
    >
      <CategoryIcon category={category} />
      <span className="font-semibold text-white">{category.label}</span>
    </button>
  )
}
