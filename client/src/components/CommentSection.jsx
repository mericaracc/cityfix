import { useState } from 'react';
import { addComment } from '../api.js';
import { LIMITS } from '../constants.js';
import { formatDate } from '../format.js';
import { validateComment } from '../validation.js';
import TextField from './TextField.jsx';
import { CommentIcon } from './Icons.jsx';

export default function CommentSection({ issueId, comments, onCommentAdded }) {
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Focusing the field makes screen readers read its label and the linked error.
  function showError(message) {
    setError(message);
    document.getElementById('comment-text').focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatusMessage('');
    const validationError = validateComment(text);
    if (validationError) {
      showError(validationError);
      return;
    }
    setSending(true);
    try {
      const comment = await addComment(issueId, { author: author.trim() || undefined, text: text.trim() });
      onCommentAdded(comment);
      setText('');
      setError('');
      setStatusMessage('Comment posted.');
    } catch (err) {
      showError(err.details?.text || err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="card p-5 sm:p-6">
      <h2 id="comments-heading" className="flex items-center gap-2 text-xl font-bold">
        <CommentIcon className="h-5 w-5 text-teal-700" />
        Comments ({comments.length})
      </h2>

      {comments.length === 0 ? (
        <p className="mt-3 text-slate-600">No comments yet. Add details that could help the city crew.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {comments.map((comment) => (
            <li key={comment.id} className="py-3">
              <p className="text-sm">
                <span className="font-semibold">{comment.author}</span>{' '}
                <time dateTime={comment.at} className="text-slate-600">
                  {formatDate(comment.at)}
                </time>
              </p>
              <p className="mt-1 whitespace-pre-line text-slate-800">{comment.text}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4 border-t border-slate-100 pt-5">
        <h3 className="font-bold">Add a comment</h3>
        <TextField
          id="comment-author"
          label="Your name"
          optional
          value={author}
          maxLength={LIMITS.reporterName.max}
          autoComplete="name"
          onChange={(event) => setAuthor(event.target.value)}
        />
        <TextField
          id="comment-text"
          label="Comment"
          multiline
          error={error}
          hint={`Up to ${LIMITS.comment.max} characters. ${text.length} used.`}
          value={text}
          maxLength={LIMITS.comment.max}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={sending}>
            {sending ? 'Posting…' : 'Post comment'}
          </button>
          <p aria-live="polite" className="text-sm font-semibold text-emerald-800">
            {statusMessage}
          </p>
        </div>
      </form>
    </section>
  );
}
