import { useT } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState } from 'react'

const types = ['image/jpeg', 'image/png', 'image/webp']
const maxBytes = 3 * 1024 * 1024

export function photoError(file) {
  if (file && (!types.includes(file.type) || file.size === 0 || file.size > maxBytes)) {
    return 'Photo must be a JPEG, PNG or WebP image up to 3 MB'
  }
  return ''
}

export default function PhotoInput({ name, label, hint, file, onChange, disabled }) {
  const t = useT()
  const input = useRef(null)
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
        accept={types.join(',')}
        className="form-input block text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:font-semibold file:text-white"
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={name + '-help'}
        onChange={(event) => onChange(event.target.files[0] || null)}
      />
      <p id={name + '-help'} className="text-muted">
        {error
          ? <span role="alert" className="text-red-300">{t(error)}</span>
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
