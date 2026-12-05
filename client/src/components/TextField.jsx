// A labelled text input or textarea with optional hint and error message.
// The hint and error are linked with aria-describedby so screen readers read
// them together with the label; aria-invalid marks the field as wrong.
export default function TextField({
  id,
  label,
  hint,
  error,
  multiline = false,
  optional = false,
  className = '',
  ...inputProps
}) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const Control = multiline ? 'textarea' : 'input';

  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span className="font-normal text-slate-600"> (optional)</span>}
      </label>
      {hint && (
        <p id={hintId} className="mb-1.5 text-sm text-slate-600">
          {hint}
        </p>
      )}
      <Control
        id={id}
        name={id}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className="input"
        rows={multiline ? 5 : undefined}
        {...inputProps}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ id, children }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-rose-800">
      <span aria-hidden="true">!</span>
      {children}
    </p>
  );
}
