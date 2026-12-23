import { useT } from '../i18n/useLanguage'
import styles from './Field.module.css'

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
      <label className={styles.label} htmlFor={name}>{label}</label>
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
        <p role={error ? 'alert' : undefined} id={name + '-help'} className={styles.help}>
          {error ? t(error) : hint}
        </p>
      )}
    </div>
  )
}
