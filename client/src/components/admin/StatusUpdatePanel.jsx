import { useState } from 'react'
import PhotoInput, { photoError } from '../PhotoInput'
import { statuses } from '../StatusChip'

const suggestions = {
  open: 'Reopened for another look',
  in_progress: 'Crew assigned',
  fixed: 'Repaired — thank you for reporting',
}

const nextStatus = { open: 'in_progress', in_progress: 'fixed', fixed: 'open' }

export default function StatusUpdatePanel({ report, saving, onSave, onCancel }) {
  const [status, setStatus] = useState(nextStatus[report.status])
  // Keep a draft for each choice so switching back restores the admin's edits.
  const [notes, setNotes] = useState(suggestions)
  const [afterPhoto, setAfterPhoto] = useState(null)
  const [error, setError] = useState('')
  const note = notes[status].trim()
  const invalid = note.length < 3 || note.length > 200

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
        <legend className="text-sm font-semibold">New status<span className="sr-only"> for {report.code}</span></legend>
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
              {item.label}
              {key === report.status && <span className="text-sm text-muted">(current)</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
          <label className="font-semibold" htmlFor="public-note">Public note for the citizen</label>
          <span id="note-count" className="text-muted">{note.length} / 200</span>
        </div>
        <textarea
          className="form-input block"
          id="public-note"
          name="note"
          rows={3}
          required
          disabled={saving}
          value={notes[status]}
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
          label="After photo"
          file={afterPhoto}
          disabled={saving}
          onChange={(file) => {
            setAfterPhoto(file)
            setError('')
          }}
        />
      )}
      {error && <p id="note-error" role="alert" className="error-box">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button className="secondary" type="button" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
