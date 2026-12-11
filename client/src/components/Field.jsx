export default function Field({ name, label, type = 'text', autoComplete, error, hint }) {
  return (
    <div>
      <label className="mb-2 block font-semibold" htmlFor={name}>{label}</label>
      <input
        className="w-full rounded-xl border border-muted/70 bg-night/80 px-4 py-3 text-white"
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? name + '-help' : undefined}
      />
      {(error || hint) && (
        <p id={name + '-help'} className={`mt-2 text-sm ${error ? 'text-red-300' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}
