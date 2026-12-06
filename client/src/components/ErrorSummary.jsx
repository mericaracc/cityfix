import { forwardRef } from 'react';
import { AlertIcon } from './Icons.jsx';

// Lists every form error at the top of the form, with links that move focus to the field.
// role="alert" makes screen readers announce it as soon as it appears.
const ErrorSummary = forwardRef(function ErrorSummary({ errors, fieldIds }, ref) {
  function focusField(event, field) {
    event.preventDefault();
    document.getElementById(fieldIds[field])?.focus();
  }

  return (
    <div ref={ref} tabIndex={-1} role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-5 text-rose-900">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <AlertIcon className="h-5 w-5" />
        Please fix {Object.keys(errors).length === 1 ? 'this problem' : 'these problems'}
      </h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {Object.entries(errors).map(([field, message]) => (
          <li key={field}>
            <a href={`#${fieldIds[field]}`} onClick={(event) => focusField(event, field)} className="font-semibold underline underline-offset-4">
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
});

export default ErrorSummary;
