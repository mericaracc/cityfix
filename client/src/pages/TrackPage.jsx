import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { trackIssue } from '../api.js';
import { districtLabel } from '../constants.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import CategoryTag from '../components/CategoryTag.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import MyReportsList from '../components/MyReportsList.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import TextField from '../components/TextField.jsx';

function TrackResult({ issue }) {
  return (
    <section aria-labelledby="track-result-heading" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={issue.status} />
        <CategoryTag category={issue.category} />
      </div>
      <h2 id="track-result-heading" className="mt-3 text-xl font-semibold tracking-tight">
        {issue.title}
      </h2>
      <p className="mt-1 text-muted">
        {issue.address}, {districtLabel(issue.district)}
      </p>
      <div className="mt-6">
        <StatusTimeline history={issue.history} />
      </div>
      <Link to={`/issues/${issue.id}`} className="btn-primary mt-6">
        Open full report
      </Link>
    </section>
  );
}

// Looks up a code; a 404 becomes a friendlier message that repeats the code.
async function findByCode(code) {
  try {
    return await trackIssue(code);
  } catch (err) {
    if (err.status === 404) throw new Error(`No report has the code ${code}. Check the code and try again.`);
    throw err;
  }
}

export default function TrackPage() {
  useDocumentTitle('Track a report');
  // The code lives in the URL (?code=CF-…), so the Home page box can link here and a result can be bookmarked.
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCode = (searchParams.get('code') ?? '').trim().toUpperCase();
  const [code, setCode] = useState(urlCode);
  const [inputError, setInputError] = useState('');
  const { data: issue, error: requestError, loading } = useFetch(
    () => (urlCode ? findByCode(urlCode) : Promise.resolve(null)),
    [urlCode]
  );

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setInputError('Enter the tracking code you received, for example CF-7K2Q9M.');
      document.getElementById('tracking-code').focus();
      return;
    }
    setInputError('');
    setSearchParams({ code: trimmed });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="Track a report">Enter the tracking code you got after reporting to see where the fix stands.</PageHeader>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="space-y-6 lg:col-span-7">
          <form onSubmit={handleSubmit} noValidate className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
            <TextField
              id="tracking-code"
              label="Tracking code"
              hint="It looks like CF-7K2Q9M. Upper or lower case both work."
              error={inputError}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="flex-1"
            />
            <button type="submit" className="btn-primary" disabled={loading}>
              Find report
            </button>
          </form>

          {urlCode && loading && <LoadingMessage>Looking up the code…</LoadingMessage>}
          {!loading && requestError && <ErrorMessage error={requestError} />}
          {!loading && !requestError && issue && <TrackResult issue={issue} />}
        </div>

        <div className="lg:col-span-5">
          <MyReportsList />
        </div>
      </div>
    </div>
  );
}
