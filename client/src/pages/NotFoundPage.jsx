import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import Kicker from '../components/Kicker.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Kicker className="mb-2">Error 404</Kicker>
      <PageHeader title="Page not found">
        There is nothing at this address. It may have been mistyped, or the page was moved.
      </PageHeader>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="btn-primary">
          Go to the home page
        </Link>
        <Link to="/issues" className="btn-secondary">
          Browse reports
        </Link>
      </div>
    </div>
  );
}
