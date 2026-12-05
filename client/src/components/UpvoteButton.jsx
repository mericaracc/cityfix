import { useState } from 'react';
import { upvoteIssue } from '../api.js';
import { STORAGE_KEYS } from '../constants.js';
import useStoredState from '../hooks/useStoredState.js';
import { HandIcon } from './Icons.jsx';

// "Me too" button. The browser remembers which issues it supported,
// so each visitor can add one vote per issue (the server does not check this).
// `issueTitle` is optional: pass it when several buttons share a page, so each has a unique name for screen readers.
export default function UpvoteButton({ issueId, issueTitle, upvotes, onUpvoted }) {
  const [votedIds, setVotedIds] = useStoredState(STORAGE_KEYS.upvoted, []);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const hasVoted = votedIds.includes(issueId);

  async function handleClick() {
    setSending(true);
    setError('');
    try {
      const result = await upvoteIssue(issueId);
      setVotedIds((ids) => [...ids, issueId]);
      onUpvoted(result.upvotes);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={hasVoted || sending}
        className={hasVoted ? 'btn border border-teal-300 bg-teal-50 text-teal-900' : 'btn-primary'}
      >
        <HandIcon className="h-5 w-5" />
        {hasVoted ? 'You said me too' : 'Me too, this affects me'}
        {issueTitle && <span className="sr-only">: {issueTitle}</span>}
      </button>
      <p aria-live="polite" className="mt-2 text-sm text-slate-700">
        <span className="font-semibold">{upvotes}</span> {upvotes === 1 ? 'person has' : 'people have'} said me too.
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm font-semibold text-rose-800">
          {error}
        </p>
      )}
    </div>
  );
}
