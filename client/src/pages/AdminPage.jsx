import { useState } from 'react';
import { getIssues } from '../api.js';
import { STORAGE_KEYS } from '../constants.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import useStoredState from '../hooks/useStoredState.js';
import AdminIssueRow from '../components/AdminIssueRow.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';
import TextField from '../components/TextField.jsx';

function TokenForm({ notice, onSubmit }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    if (!value.trim()) {
      setError('Enter the admin token.');
      document.getElementById('admin-token').focus();
      return;
    }
    onSubmit(value.trim());
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-5 sm:p-6">
      {notice && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 font-medium text-rose-900">
          {notice}
        </p>
      )}
      <TextField
        id="admin-token"
        label="Admin token"
        hint="Kept only until you close this tab."
        type="password"
        autoComplete="current-password"
        error={error}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit" className="btn-primary">
        Sign in
      </button>
    </form>
  );
}

function IssueTable({ token, onUnauthorized }) {
  const { data: issues, setData: setIssues, error, loading, reload } = useFetch(() => getIssues({ sort: 'newest' }), []);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState(null);

  function handleError(err) {
    if (err.status === 401) {
      onUnauthorized();
      return;
    }
    setMessage('');
    setActionError(err);
  }

  function handleMessage(text) {
    setActionError(null);
    setMessage(text);
  }

  if (loading) return <LoadingMessage>Loading reports…</LoadingMessage>;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  return (
    <>
      <p aria-live="polite" className="mb-3 min-h-[1.5rem] font-medium text-emerald-800">
        {message}
      </p>
      {actionError && (
        <div className="mb-4">
          <ErrorMessage error={actionError} />
        </div>
      )}
      {/* Wide table: on small screens it scrolls sideways; tabIndex lets keyboard users scroll it. */}
      <div role="region" aria-labelledby="admin-table-caption" tabIndex={0} className="card overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left">
          <caption id="admin-table-caption" className="px-4 py-4 text-left text-lg font-semibold tracking-tight">
            All reports ({issues.length})
          </caption>
          <thead className="border-y border-rule bg-gray-50 text-xs font-medium uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Report</th>
              <th scope="col" className="px-4 py-3">Current status</th>
              <th scope="col" className="px-4 py-3">New status</th>
              <th scope="col" className="px-4 py-3">Note for the timeline</th>
              <th scope="col" className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {issues.map((issue) => (
              <AdminIssueRow
                key={issue.id}
                issue={issue}
                token={token}
                onUpdated={(updated) => setIssues((list) => list.map((item) => (item.id === updated.id ? updated : item)))}
                onDeleted={(id) => setIssues((list) => list.filter((item) => item.id !== id))}
                onError={handleError}
                onMessage={handleMessage}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminPage() {
  useDocumentTitle('Admin');
  // sessionStorage: the token is forgotten when the tab is closed.
  const [token, setToken] = useStoredState(STORAGE_KEYS.adminToken, null, window.sessionStorage);
  const [notice, setNotice] = useState('');

  function handleUnauthorized() {
    setToken(null);
    setNotice('The admin token was not accepted. Enter it again.');
  }

  function handleSignIn(value) {
    setNotice('');
    setToken(value);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="Admin">For city staff: update the status of reports and remove spam.</PageHeader>
      {token ? (
        <>
          <button type="button" onClick={() => setToken(null)} className="btn-secondary mb-6">
            Sign out
          </button>
          <IssueTable token={token} onUnauthorized={handleUnauthorized} />
        </>
      ) : (
        // A narrow sign-in card, so the token field is not stretched across the page.
        <div className="max-w-xl">
          <TokenForm notice={notice} onSubmit={handleSignIn} />
        </div>
      )}
    </div>
  );
}
