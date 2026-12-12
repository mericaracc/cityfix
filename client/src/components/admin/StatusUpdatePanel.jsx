import { useT } from '../../i18n/LanguageProvider'
import { useState } from 'react'
import PhotoInput, { photoError } from '../PhotoInput'
import { statuses } from '../../statuses'
import { suggestions } from '../../i18n/history'

const nextStatus = { open: 'in_progress', in_progress: 'fixed', fixed: 'open' }

export default function StatusUpdatePanel({ report, saving, onSave, onCancel }) {
  const t = useT()
  const [status, setStatus] = useState(nextStatus[report.status])
  // Keep a draft for each choice so switching back restores the admin's edits.
  const [notes, setNotes] = useState({})
  const [afterPhoto, setAfterPhoto] = useState(null)
  const [error, setError] = useState('')
  const draft = notes[status] ?? t(suggestions[status])
  const length = draft.trim().length
  const invalid = length < 3 || length > 200

  async function submit(event) {
    event.preventDefault()
    if (invalid) {
      setError('Add a short note for the citizen (3–200 characters)')
      event.currentTarget.elements.note.focus()
      return
    }
    setError('')
    if (photoError(afterPhoto)) return event.currentTarget.elements.afterPhoto.focus()
    try {
      // Save untouched suggestions in English so each reader sees their own language.
      const note = notes[status]?.trim() ?? suggestions[status]
      await onSave({ status, note, afterPhoto })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form
      id={'update-' + report.code}
      className="mt-4 space-y-4 rounded-xl border border-edge bg-night/70 p-4"
      noValidate
      onSubmit={submit}
    >
      <fieldset disabled={saving} className="min-w-0">
        <legend className="text-sm font-semibold">{t('New status')}<span className="sr-only"> {t('for {code}', { code: report.code })}</span></legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {Object.entries(statuses).map(([key, item]) => (
            <label key={key} className="flex min-h-9 items-center gap-2 text-[0.9375rem]">
              <input
                type="radio"
                name="status"
                value={key}
                className="h-4 w-4 accent-coral"
                disabled={key === report.status}
                checked={key === status}
                onChange={() => {
                  setStatus(key)
                  setAfterPhoto(null)
                  setError('')
                }}
              />
              {t(item.label)}
              {key === report.status && <span className="text-sm text-muted">{t('(current)')}</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
          <label className="font-semibold" htmlFor="public-note">{t('Public note for the citizen')}</label>
          <span id="note-count" className="text-muted">{length} / 200</span>
        </div>
        <textarea
          className="form-input block"
          id="public-note"
          name="note"
          rows={3}
          required
          disabled={saving}
          value={draft}
          onChange={(event) => {
            setNotes({ ...notes, [status]: event.target.value })
            setError('')
          }}
          aria-invalid={invalid && Boolean(error)}
          aria-describedby={error ? 'note-count note-error' : 'note-count'}
        />
      </div>
      {status === 'fixed' && (
        <PhotoInput
          name="afterPhoto"
          label={t('After photo')}
          file={afterPhoto}
          disabled={saving}
          onChange={(file) => {
            setAfterPhoto(file)
            setError('')
          }}
        />
      )}
      {error && <p id="note-error" role="alert" className="error-box">{t(error)}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="primary" type="submit" disabled={saving}>{saving ? t('Saving…') : t('Save')}</button>
        <button className="secondary" type="button" disabled={saving} onClick={onCancel}>{t('Cancel')}</button>
      </div>
    </form>
  )
}
