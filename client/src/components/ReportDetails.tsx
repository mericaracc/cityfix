import type { ReportText } from '../types'
import { reportFieldError, reportFields, type ReportField } from './reportFields'
import { useT } from '../i18n/useLanguage'
import { useState } from 'react'

type TextFieldProps = {
  field: ReportField
  attempted: boolean
  value: string
  onChange: (value: string) => void
}

function TextField({ field, attempted, value, onChange }: TextFieldProps) {
  const t = useT()
  const { name, label, min, max, multiline } = field
  const [touched, setTouched] = useState(false)
  const length = value.trim().length
  const error = attempted || touched || length > max ? reportFieldError(value, field) : ''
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
        className={`mt-1 text-sm ${invalid ? 'text-danger' : 'text-muted'}`}>
        {invalid
          ? t(error, { label: t(label), min, max })
          : t('At least {min} characters.', { min })}
      </p>
    </div>
  )
}

type ReportDetailsProps = {
  details: ReportText
  attempted: boolean
  onChange: (details: ReportText) => void
}

export default function ReportDetails({ details, onChange, attempted }: ReportDetailsProps) {
  return (
    <section className="space-y-3" aria-labelledby="step-heading">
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
