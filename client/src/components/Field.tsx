import { useT } from '../i18n/useLanguage'

type FieldProps = {
  name: string
  label: string
  type?: 'text' | 'email' | 'password'
  autoComplete?: string
  error?: string
  hint?: string
}

export default function Field({ name, label, type = 'text', autoComplete, error, hint }: FieldProps) {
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
        <p role={error ? 'alert' : undefined} id={name + '-help'} className={`mt-2 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {error ? t(error) : hint}
        </p>
      )}
    </div>
  )
}
