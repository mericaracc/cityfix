import { categoryLabel } from '../constants.js';
import { CategoryIcon } from './Icons.jsx';

export default function CategoryTag({ category }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
      <CategoryIcon category={category} className="h-4 w-4 text-teal-700" />
      {categoryLabel(category)}
    </span>
  );
}
