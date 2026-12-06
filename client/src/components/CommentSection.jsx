import { useState } from 'react';
import { addComment } from '../api.js';
import { LIMITS } from '../constants.js';
import { formatDate } from '../format.js';
import { validateComment } from '../validation.js';
import TextField from './TextField.jsx';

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
    // Each comment shows the resident's words first, then the name and date underneath.
    <section aria-labelledby="comments-heading" className="card p-5">
      <h2 id="comments-heading" className="text-lg font-semibold tracking-tight">
        Letters from residents ({comments.length})
      </h2>

      {comments.length === 0 ? (
        <p className="mt-3 text-muted">No comments yet. Add details that could help the city crew.</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule">
          {comments.map((comment) => (
            <li key={comment.id} className="py-4">
              <p className="whitespace-pre-line leading-relaxed">{comment.text}</p>
              <p className="mt-1.5 text-sm text-muted">
                <span className="font-medium text-ink">{comment.author}</span>,{' '}
                <time dateTime={comment.at}>
                  {formatDate(comment.at)}
                </time>
              </p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4 border-t border-rule pt-5">
        <h3 className="font-semibold">Add a comment</h3>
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
          <p aria-live="polite" className="text-sm font-medium text-emerald-800">
            {statusMessage}
          </p>
        </div>
      </form>
    </section>
  );
}
