import { categoryLabel } from '../constants.js';
import { CategoryIcon } from './Icons.jsx';

export default function CategoryTag({ category }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
      <CategoryIcon category={category} className="h-4 w-4" />
      {categoryLabel(category)}
    </span>
  );
}
