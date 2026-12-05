import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import TrackingTicket from './TrackingTicket.jsx';

export default function ReportSuccess({ issue, onReportAnother }) {
  const headingRef = useRef(null);

  // Move focus to the confirmation so screen readers announce it right away.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="mx-auto max-w-2xl text-center">
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold tracking-tight text-harbor focus:outline-none sm:text-4xl">
        Thank you. Your report is in.
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-lg text-slate-700">
        Keep this code to check on &ldquo;{issue.title}&rdquo; at any time. It is also saved under My reports in this browser.
      </p>
      <div className="my-8">
        <TrackingTicket code={issue.trackingCode} />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to={`/issues/${issue.id}`} className="btn-primary">
          View your report
        </Link>
        <Link to="/track" className="btn-secondary">
          Go to My reports
        </Link>
        <button type="button" onClick={onReportAnother} className="btn-secondary">
          Report another problem
        </button>
      </div>
    </div>
  );
}
