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
    <form onSubmit={handleSubmit} noValidate className="space-y-4 border-y-2 border-ink py-6">
      {notice && (
        <p role="alert" className="border-l-4 border-rose-800 bg-rose-50 p-3 font-semibold text-rose-900">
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
      <p aria-live="polite" className="mb-3 min-h-[1.5rem] font-semibold text-emerald-800">
        {message}
      </p>
      {actionError && (
        <div className="mb-4">
          <ErrorMessage error={actionError} />
        </div>
      )}
      {/* Wide table: on small screens it scrolls sideways; tabIndex lets keyboard users scroll it. */}
      <div role="region" aria-labelledby="admin-table-caption" tabIndex={0} className="overflow-x-auto border-y-2 border-ink">
        <table className="w-full min-w-[56rem] text-left">
          <caption id="admin-table-caption" className="py-3 text-left text-xl font-bold tracking-tight">
            All reports ({issues.length})
          </caption>
          <thead className="micro border-y border-ink">
            <tr>
              <th scope="col" className="p-3">Report</th>
              <th scope="col" className="p-3">Current status</th>
              <th scope="col" className="p-3">New status</th>
              <th scope="col" className="p-3">Note for the timeline</th>
              <th scope="col" className="p-3">Actions</th>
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
      <PageHeader number="05" title="Admin">For city staff: update the status of reports and remove spam.</PageHeader>
      {token ? (
        <>
          <button type="button" onClick={() => setToken(null)} className="btn-secondary mb-6">
            Sign out
          </button>
          <IssueTable token={token} onUnauthorized={handleUnauthorized} />
        </>
      ) : (
        // Lines up with the page title: columns 3 to 8 of the 12-column grid.
        <div className="md:grid md:grid-cols-12 md:gap-x-6">
          <div className="md:col-span-6 md:col-start-3">
            <TokenForm notice={notice} onSubmit={handleSignIn} />
          </div>
        </div>
      )}
    </div>
  );
}
