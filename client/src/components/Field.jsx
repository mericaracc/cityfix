import { useT } from '../i18n/LanguageProvider'

export default function Field({ name, label, type = 'text', autoComplete, error, hint }) {
  const t = useT()
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold" htmlFor={name}>{label}</label>
      <input
        className="form-input"
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? name + '-help' : undefined}
      />
      {(error || hint) && (
        <p role={error ? 'alert' : undefined} id={name + '-help'} className={`mt-2 text-sm ${error ? 'text-red-300' : 'text-muted'}`}>
          {error ? t(error) : hint}
        </p>
      )}
    </div>
  )
}
