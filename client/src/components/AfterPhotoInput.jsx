import { forwardRef } from 'react';
import { FieldError } from './TextField.jsx';

// Optional "after" photo when staff mark a report as resolved (SPEC F2).
// `issueTitle` makes the label unique when many rows are on one page.
// The ref lets the row clear the input after saving (a file input can only be cleared, not set).
const AfterPhotoInput = forwardRef(function AfterPhotoInput({ id, issueTitle, error, onChange }, ref) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        After photo<span className="sr-only"> for {issueTitle}</span> <span className="font-normal text-muted">(optional)</span>
      </label>
      <input
        ref={ref}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.files[0] ?? null)}
        className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-solid file:border-gray-300 file:bg-white file:px-3 file:py-1.5 file:font-semibold file:text-ink hover:file:bg-gray-50"
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
});

export default AfterPhotoInput;
