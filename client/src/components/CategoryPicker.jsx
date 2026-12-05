import { CATEGORIES } from '../constants.js';
import { CategoryIcon } from './Icons.jsx';
import { FieldError } from './TextField.jsx';

// Radio buttons styled as cards. The real <input type="radio"> stays in the
// page (visually hidden), so arrow keys and screen readers work as usual.
// The chosen card gets a thick red left edge AND a ✓ mark, so it is not shown by colour alone.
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
              className="flex h-full cursor-pointer items-start gap-3 rounded border border-ink bg-white p-4 hover:bg-paper peer-checked:border-l-8 peer-checked:border-l-signal peer-checked:pl-[calc(1rem-7px)] peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"
            >
              <CategoryIcon category={category.id} className="mt-0.5 h-6 w-6 shrink-0" />
              <span>
                <span className="block font-bold">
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
