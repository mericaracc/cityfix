import type { PublicReport, Status, StatusChange } from '../../types'
import { errorMessage } from '../../errors'
import { useT } from '../../i18n/useLanguage'
import { useState, type SubmitEvent } from 'react'
import PhotoInput from '../PhotoInput'
import { photoError } from '../photoError'
import { statuses, statusKeys } from '../../statuses'
import { suggestions } from '../../i18n/history'
import styles from './StatusUpdatePanel.module.css'

const nextStatus: Record<Status, Status> = { open: 'in_progress', in_progress: 'fixed', fixed: 'open' }

type StatusUpdatePanelProps = {
  report: PublicReport
  saving: boolean
  onSave: (changes: StatusChange) => Promise<void>
  onCancel: () => void
}

export default function StatusUpdatePanel({ report, saving, onSave, onCancel }: StatusUpdatePanelProps) {
  const t = useT()
  const [status, setStatus] = useState(nextStatus[report.status])
  // Keep a draft for each choice so switching back restores the admin's edits.
  const [notes, setNotes] = useState<Partial<Record<Status, string>>>({})
  const [afterPhoto, setAfterPhoto] = useState<File | null>(null)
  const [error, setError] = useState('')
  const draft = notes[status] ?? t(suggestions[status])
  const length = draft.trim().length
  const invalid = length < 3 || length > 200

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (invalid) {
      setError('Add a short note for the citizen (3–200 characters)')
      document.getElementById('public-note')?.focus()
      return
    }
    setError('')
    if (photoError(afterPhoto)) return document.getElementById('afterPhoto')?.focus()
    try {
      // Save untouched suggestions in English so each reader sees their own language.
      const note = notes[status]?.trim() ?? suggestions[status]
      await onSave({ status, note, afterPhoto })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <form
      id={'update-' + report.code}
      className={styles.panel}
      noValidate
      onSubmit={submit}
    >
      <fieldset disabled={saving}>
        <legend>{t('New status')}<span className="visually-hidden"> {t('for {code}', { code: report.code })}</span></legend>
        <div className={styles.choices}>
          {statusKeys.map(key => (
            <label key={key}>
              <input
                type="radio"
                name="status"
                value={key}
                disabled={key === report.status}
                checked={key === status}
                onChange={() => {
                  setStatus(key)
                  setAfterPhoto(null)
                  setError('')
                }}
              />
              {t(statuses[key].label)}
              {key === report.status && <span className={styles.current}>{t('(current)')}</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className={styles.fieldHeader}>
          <label htmlFor="public-note">{t('Public note for the citizen')}</label>
          <span id="note-count">{length} / 200</span>
        </div>
        <textarea
          className="form-input"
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
      <div className={styles.actions}>
        <button className="primary" type="submit" disabled={saving}>{saving ? t('Saving…') : t('Save')}</button>
        <button className="secondary" type="button" disabled={saving} onClick={onCancel}>{t('Cancel')}</button>
      </div>
    </form>
  )
}
