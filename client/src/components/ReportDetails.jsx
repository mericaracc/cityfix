import { useT } from '../i18n/LanguageProvider'
import { useState } from 'react'

// Counters, error messages and the submit check share the same limits.
export const reportFields = [
  { name: 'title', label: 'Title', min: 5, max: 80, minWords: 1 },
  { name: 'description', label: 'Description', min: 10, max: 1000, minWords: 3, multiline: true },
]

export function invalidLength(value, { min, max }) {
  const length = value.trim().length
  return length < min || length > max
}

// Keep in sync with the server.
export function meaningfulTextError(text, { minWords }) {
  const words = text.match(/\p{L}{2,}/gu) ?? []
  const letters = text.match(/\p{L}/gu) ?? []
  const nonSpace = text.match(/\S/gu) ?? []
  if (words.length < minWords || letters.length * 2 < nonSpace.length || /(.)\1{5,}/su.test(text)) {
    return minWords === 1
      ? 'Use words in the title, not only numbers or symbols'
      : 'Describe the problem in words (at least 3 words)'
  }
  return ''
}

export function reportFieldError(value, field) {
  if (invalidLength(value, field)) return '{label} must be {min}–{max} characters.'
  return meaningfulTextError(value.trim(), field)
}

function TextField({ field, attempted, value, onChange }) {
  const t = useT()
  const { name, label, min, max, multiline } = field
  const [touched, setTouched] = useState(false)
  const length = value.trim().length
  const error = (attempted || touched || length > max) && reportFieldError(value, field)
  const invalid = Boolean(error)
  const Control = multiline ? 'textarea' : 'input'

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
        <label htmlFor={name} className="font-semibold">{t(label)}</label>
        <span id={name + '-count'} className="text-muted">{length} / {max}</span>
      </div>
      <Control
        className="form-input"
        id={name}
        name={name}
        rows={multiline ? 4 : undefined}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={invalid}
        aria-describedby={name + '-count ' + name + '-help'}
      />
      <p id={name + '-help'} role={invalid ? 'alert' : undefined}
        className={`mt-1 text-sm ${invalid ? 'text-red-300' : 'text-muted'}`}>
        {invalid
          ? t(error, { label: t(label), min, max })
          : t('At least {min} characters.', { min })}
      </p>
    </div>
  )
}

export default function ReportDetails({ details, onChange, attempted }) {
  const t = useT()
  return (
    <section className="space-y-3">
      <h2 className="section-title">{t('3. Describe the problem')}</h2>
      {reportFields.map((field) => (
        <TextField
          key={field.name}
          field={field}
          value={details[field.name]}
          onChange={(value) => onChange({ ...details, [field.name]: value })}
          attempted={attempted}
        />
      ))}
    </section>
  )
}
