import { useT } from '../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { photoError, photoTypes } from './photoError'

type PhotoInputProps = {
  name: 'photo' | 'afterPhoto'
  label: string
  hint?: string
  file: File | null
  disabled: boolean
  onChange: (file: File | null) => void
}

export default function PhotoInput({ name, label, hint, file, onChange, disabled }: PhotoInputProps) {
  const t = useT()
  // Return focus to the file picker after removing its preview.
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState('')
  const error = photoError(file)

  useEffect(() => {
    if (!file || error) {
      setPreview('')
      return
    }
    // Release the local URL when the file changes or the form closes.
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file, error])

  function remove() {
    if (!input.current) return
    input.current.value = ''
    input.current.focus()
    onChange(null)
  }

  return (
    <div className="space-y-2 text-sm">
      <label className="block font-semibold" htmlFor={name}>{label}</label>
      <input
        ref={input}
        type="file"
        id={name}
        name={name}
        accept={photoTypes.join(',')}
        className="form-input block text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:font-semibold file:text-strong"
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={name + '-help'}
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      <p id={name + '-help'} className="text-muted">
        {error
          ? <span role="alert" className="text-danger">{t(error)}</span>
          : t('JPEG, PNG or WebP up to 3 MB.')} {hint}
      </p>
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          {!error && preview && (
            <img src={preview} alt={t('Selected photo preview')} width="128" height="96"
              className="h-24 w-32 rounded-lg bg-night object-contain" />
          )}
          <button type="button" className="secondary" disabled={disabled} onClick={remove}>{t('Remove')}</button>
        </div>
      )}
    </div>
  )
}
