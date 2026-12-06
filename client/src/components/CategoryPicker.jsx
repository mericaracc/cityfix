import { CATEGORIES } from '../constants.js';
import { CategoryIcon } from './Icons.jsx';
import { FieldError } from './TextField.jsx';

// Radio buttons styled as cards. The real <input type="radio"> stays in the
// page (visually hidden), so arrow keys and screen readers work as usual.
// The chosen card gets a red border, a light red tint AND a ✓ mark, so it is not shown by colour alone.
export default function CategoryPicker({ value, error, onChange }) {
  const errorId = error ? 'category-error' : undefined;

  return (
    <fieldset aria-describedby={errorId}>
      <legend className="label">What kind of problem is it?</legend>
      <div className="mt-1 grid gap-3 sm:grid-cols-2">
        {CATEGORIES.map((category) => (
          <div key={category.id}>
            <input
              type="radio"
              id={`category-${category.id}`}
              name="category"
              value={category.id}
              checked={value === category.id}
              onChange={() => onChange(category.id)}
              aria-invalid={error ? 'true' : 'false'}
              className="peer sr-only"
            />
            <label
              htmlFor={`category-${category.id}`}
              className="flex h-full cursor-pointer items-start gap-3 rounded-xl border border-rule bg-white p-4 hover:bg-gray-50 peer-checked:border-signal peer-checked:bg-red-50 peer-checked:ring-1 peer-checked:ring-signal peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal"
            >
              <CategoryIcon category={category.id} className="mt-0.5 h-6 w-6 shrink-0" />
              <span>
                <span className="block font-semibold">
                  {category.label}
                  {value === category.id && <span aria-hidden="true"> ✓</span>}
                </span>
                <span className="block text-sm text-muted">{category.hint}</span>
              </span>
            </label>
          </div>
        ))}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  );
}
