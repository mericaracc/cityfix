import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import PageHeader from '../components/PageHeader.jsx';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <PageHeader number="404" title="Page not found">
        There is nothing at this address. It may have been mistyped, or the page was moved.
      </PageHeader>
      {/* Lines up with the title: columns 3 to 12 of the page grid. */}
      <div className="md:grid md:grid-cols-12 md:gap-x-6">
        <div className="flex flex-wrap gap-3 md:col-span-10 md:col-start-3">
          <Link to="/" className="btn-primary">
            Go to the home page
          </Link>
          <Link to="/issues" className="btn-secondary">
            Browse reports
          </Link>
        </div>
      </div>
    </div>
  );
}
