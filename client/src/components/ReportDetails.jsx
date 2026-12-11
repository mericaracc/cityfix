import { useState } from 'react'

// Counters, error messages and the submit check share the same limits.
export const reportFields = [
  { name: 'title', label: 'Title', min: 5, max: 80 },
  { name: 'description', label: 'Description', min: 10, max: 1000, multiline: true },
]

export function invalidLength(value, { min, max }) {
  const length = value.trim().length
  return length < min || length > max
}

function TextField({ field, attempted, value, onChange }) {
  const { name, label, min, max, multiline } = field
  const [touched, setTouched] = useState(false)
  const length = value.trim().length
  const invalid = (attempted || touched || length > max) && invalidLength(value, field)
  const Control = multiline ? 'textarea' : 'input'

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
        <label htmlFor={name} className="font-semibold">{label}</label>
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
        {invalid ? `${label} must be ${min}–${max} characters.` : `At least ${min} characters.`}
      </p>
    </div>
  )
}

export default function ReportDetails({ details, onChange, attempted }) {
  return (
    <section className="space-y-3">
      <h2 className="section-title">3. Describe the problem</h2>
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
