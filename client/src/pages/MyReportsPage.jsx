import { Link } from 'react-router-dom';
import { getMyIssues } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IssueCard from '../components/IssueCard.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import MyReportsList from '../components/MyReportsList.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Signed-in residents (SPEC v7): reports saved on the account, plus the older
// "this browser" list for reports sent before signing in or anonymously.
export default function MyReportsPage() {
  useDocumentTitle('My reports');
  const { user } = useAuth();
  const { data: issues, error, loading, reload } = useFetch(getMyIssues, []);

  let accountList;
  if (loading) accountList = <LoadingMessage>Loading your reports…</LoadingMessage>;
  else if (error) accountList = <ErrorMessage error={error} onRetry={reload} />;
  else if (issues.length === 0) {
    accountList = (
      <EmptyState title="No reports on your account yet">
        <p>
          Reports you send while signed in appear here.{' '}
          <Link to="/report" className="link">
            Report a problem
          </Link>
        </p>
      </EmptyState>
    );
  } else {
    accountList = (
      <ul className="space-y-3">
        {issues.map((issue) => (
          <li key={issue.id}>
            <IssueCard issue={issue} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="My reports">Signed in as {user.name}. Follow every problem you reported until it is fixed.</PageHeader>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <section aria-labelledby="account-reports-heading" className="lg:col-span-7">
          <h2 id="account-reports-heading" className="mb-4 text-lg font-semibold tracking-tight">
            Saved on your account
          </h2>
          {accountList}
        </section>
        <div className="lg:col-span-5">
          <MyReportsList title="Sent from this browser" />
        </div>
      </div>
    </div>
  );
}
