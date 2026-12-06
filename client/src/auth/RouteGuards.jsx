import { Link, Navigate, useLocation } from 'react-router-dom';
import Kicker from '../components/Kicker.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PublicLayout from '../components/PublicLayout.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { useAuth } from './AuthContext.jsx';
import { loginPathFor } from './redirects.js';

// Shown while a saved token is checked, so nobody is sent to /login by mistake.
function CheckingSignIn() {
  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <LoadingMessage>Checking your sign-in…</LoadingMessage>
    </main>
  );
}

// Pages for signed-in users only (e.g. /my-reports).
export function RequireUser({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <CheckingSignIn />;
  if (!user) return <Navigate to={loginPathFor(location)} replace />;
  return children;
}

function StaffOnly() {
  useDocumentTitle('City staff only');
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Kicker className="mb-2">Error 403</Kicker>
      <PageHeader title="City staff only">
        The staff portal is for city staff accounts. Your resident account can report problems and follow them under My
        reports.
      </PageHeader>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="btn-primary">
          Go to the home page
        </Link>
        <Link to="/my-reports" className="btn-secondary">
          My reports
        </Link>
      </div>
    </div>
  );
}

// The staff portal: not signed in → sign-in page; resident → a 403 message in the public layout.
export function RequireStaff({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <CheckingSignIn />;
  if (!user) return <Navigate to={loginPathFor(location)} replace />;
  if (user.role !== 'staff') {
    return (
      <PublicLayout>
        <StaffOnly />
      </PublicLayout>
    );
  }
  return children;
}
