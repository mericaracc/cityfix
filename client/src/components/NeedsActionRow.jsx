import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { updateIssueStatus } from '../api.js';
import { categoryLabel, districtLabel, findStatus } from '../constants.js';
import { validatePhoto } from '../validation.js';
import AfterPhotoInput from './AfterPhotoInput.jsx';
import { AlertIcon } from './Icons.jsx';
import StatusBadge from './StatusBadge.jsx';

const DAY_MS = 24 * 60 * 60 * 1000;
// Same two-week rule as the city status page: older than this is overdue.
const OVERDUE_DAYS = 14;

const smallButton = 'px-3 py-1.5 sm:text-sm';

// One unresolved report in the staff overview's "Needs action" table, with one-click status buttons.
// "Mark fixed" first shows an optional after-photo field and a confirm button.
export default function NeedsActionRow({ issue, onChanged, onError }) {
  const [busy, setBusy] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [afterPhoto, setAfterPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const photoInputRef = useRef(null);

  // "Mark fixed" swaps the buttons for the photo field; move focus there so keyboard users are not lost.
  useEffect(() => {
    if (fixing) photoInputRef.current?.focus();
  }, [fixing]);

  const waitingDays = Math.floor((Date.now() - new Date(issue.createdAt).getTime()) / DAY_MS);
  const overdue = waitingDays >= OVERDUE_DAYS;

  async function changeStatus(status, photo = null) {
    setBusy(true);
    try {
      await updateIssueStatus(issue.id, { status }, photo);
      onChanged(`"${issue.title}" is now ${findStatus(status).label}.`);
    } catch (err) {
      onError(err);
      setBusy(false);
    }
    // On success the page reloads the list, so this row is replaced or removed.
  }

  function handleConfirmFixed() {
    const problem = validatePhoto(afterPhoto);
    setPhotoError(problem || '');
    if (!problem) changeStatus('resolved', afterPhoto);
  }

  return (
    <tr className="align-top">
      <td className="px-4 py-3">
        <Link to={`/issues/${issue.id}`} className="link">
          {issue.title}
        </Link>
        <p className="mt-1 text-sm text-muted">
          <span className="font-mono">{issue.trackingCode}</span> · {categoryLabel(issue.category)}
        </p>
      </td>
      <td className="px-4 py-3">{districtLabel(issue.district)}</td>
      <td className="px-4 py-3">
        <StatusBadge status={issue.status} />
      </td>
      <td className="px-4 py-3 text-right font-semibold tabular-nums">{issue.upvotes}</td>
      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
        {/* Overdue is shown with an icon and a word, not only in red. */}
        {overdue ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-signal">
            <AlertIcon className="h-4 w-4 shrink-0" />
            {waitingDays} days, overdue
          </span>
        ) : (
          <span className="text-muted">
            {waitingDays} {waitingDays === 1 ? 'day' : 'days'}
          </span>
        )}
      </td>
      <td className="px-4 py-3">
        {fixing ? (
          <div className="space-y-2">
            <AfterPhotoInput ref={photoInputRef} id={`fix-photo-${issue.id}`} issueTitle={issue.title} error={photoError} onChange={setAfterPhoto} />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleConfirmFixed} disabled={busy} className={`btn-primary ${smallButton}`}>
                Save as fixed<span className="sr-only">: {issue.title}</span>
              </button>
              <button type="button" onClick={() => setFixing(false)} disabled={busy} className={`btn-secondary ${smallButton}`}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            {issue.status === 'open' ? (
              <button type="button" onClick={() => changeStatus('in_progress')} disabled={busy} className={`btn-primary ${smallButton}`}>
                Start work<span className="sr-only">: {issue.title}</span>
              </button>
            ) : (
              <button type="button" onClick={() => setFixing(true)} disabled={busy} className={`btn-primary ${smallButton}`}>
                Mark fixed<span className="sr-only">: {issue.title}</span>
              </button>
            )}
            <button type="button" onClick={() => changeStatus('rejected')} disabled={busy} className={`btn-secondary ${smallButton}`}>
              Reject<span className="sr-only">: {issue.title}</span>
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}
