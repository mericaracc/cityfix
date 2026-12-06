import { categoryLabel } from '../constants.js';
import { CategoryIcon } from './Icons.jsx';

// The category as a small gray pill: icon + name.
export default function CategoryTag({ category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-0.5 text-sm font-medium text-gray-700">
      <CategoryIcon category={category} className="h-4 w-4" />
      {categoryLabel(category)}
    </span>
  );
}
