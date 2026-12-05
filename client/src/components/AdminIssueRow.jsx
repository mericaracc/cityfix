import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteIssue, updateIssueStatus } from '../api.js';
import { LIMITS, STATUSES, categoryLabel, districtLabel, findStatus } from '../constants.js';
import { validatePhoto } from '../validation.js';
import StatusBadge from './StatusBadge.jsx';
import { FieldError } from './TextField.jsx';

// One table row: change the status (with an optional note, and an optional
// "after" photo when resolving) or delete the report.
// Results are reported to the page, which owns the token and the message area.
export default function AdminIssueRow({ issue, token, onUpdated, onDeleted, onError, onMessage }) {
  const [status, setStatus] = useState(issue.status);
  const [note, setNote] = useState('');
  const [afterPhoto, setAfterPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [busy, setBusy] = useState(false);
  const photoInputRef = useRef(null);

  async function run(action) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  function handleStatusChange(event) {
    setStatus(event.target.value);
    // The photo input only exists for "resolved"; forget a file chosen before switching away.
    setAfterPhoto(null);
    setPhotoError('');
  }

  function handleSave() {
    const problem = validatePhoto(afterPhoto);
    setPhotoError(problem || '');
    if (problem) return;

    run(async () => {
      const updated = await updateIssueStatus(issue.id, { status, note: note.trim() || undefined }, token, afterPhoto);
      setNote('');
      setAfterPhoto(null);
      if (photoInputRef.current) photoInputRef.current.value = ''; // a file input can only be cleared, not set
      onUpdated(updated);
      onMessage(`Status of "${issue.title}" saved as ${findStatus(status).label}.`);
    });
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${issue.title}"? This cannot be undone.`)) return;
    run(async () => {
      await deleteIssue(issue.id, token);
      onDeleted(issue.id);
      onMessage(`Deleted "${issue.title}".`);
    });
  }

  const statusId = `status-${issue.id}`;
  const noteId = `note-${issue.id}`;
  const photoId = `after-photo-${issue.id}`;

  return (
    <tr className="align-top">
      <td className="p-3">
        <Link to={`/issues/${issue.id}`} className="font-semibold text-teal-800 underline-offset-4 hover:underline">
          {issue.title}
        </Link>
        <p className="text-sm text-slate-600">
          <span className="font-mono">{issue.trackingCode}</span>, {categoryLabel(issue.category)}, {districtLabel(issue.district)}
        </p>
      </td>
      <td className="p-3">
        <StatusBadge status={issue.status} />
      </td>
      <td className="p-3">
        <label htmlFor={statusId} className="sr-only">
          New status for {issue.title}
        </label>
        <select id={statusId} value={status} onChange={handleStatusChange} className="input min-w-[9rem]">
          {STATUSES.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </td>
      <td className="p-3">
        <label htmlFor={noteId} className="sr-only">
          Note for {issue.title}
        </label>
        <input
          id={noteId}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={LIMITS.statusNote.max}
          placeholder="e.g. Crew scheduled"
          className="input min-w-[12rem]"
        />
        {status === 'resolved' && (
          <div className="mt-3">
            <label htmlFor={photoId} className="text-sm font-semibold">
              After photo<span className="sr-only"> for {issue.title}</span>{' '}
              <span className="font-normal text-slate-600">(optional)</span>
            </label>
            <input
              ref={photoInputRef}
              id={photoId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-invalid={photoError ? 'true' : 'false'}
              aria-describedby={photoError ? `${photoId}-error` : undefined}
              onChange={(event) => setAfterPhoto(event.target.files[0] ?? null)}
              className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-1.5 file:font-semibold file:text-teal-900"
            />
            {photoError && <FieldError id={`${photoId}-error`}>{photoError}</FieldError>}
          </div>
        )}
      </td>
      <td className="p-3">
        <div className="flex gap-2">
          <button type="button" onClick={handleSave} disabled={busy} className="btn-primary">
            Save<span className="sr-only"> status for {issue.title}</span>
          </button>
          <button type="button" onClick={handleDelete} disabled={busy} className="btn-danger">
            Delete<span className="sr-only"> {issue.title}</span>
          </button>
        </div>
      </td>
    </tr>
  );
}
