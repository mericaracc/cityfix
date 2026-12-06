import { EXPORT_URLS } from '../api.js';
import SectionHeading from './SectionHeading.jsx';

// The open data box (SPEC v5): both download links and the privacy note.
// Shown on the public dashboard and on the staff "Open data" page.
export default function OpenDataDownloads({ className = '' }) {
  return (
    <section aria-labelledby="open-data-heading" className={`card p-5 sm:p-6 ${className}`}>
      <SectionHeading id="open-data-heading">Open data</SectionHeading>
      <p className="mt-2 max-w-2xl text-muted">
        Every report is public. Download the full list to check our numbers or build something with it: title, category,
        district, status, support, dates and map position.
      </p>
      <ul className="mt-4 flex flex-wrap gap-3">
        <li>
          <a href={EXPORT_URLS.csv} download className="btn-secondary">
            Download all reports (CSV, spreadsheet)
          </a>
        </li>
        <li>
          <a href={EXPORT_URLS.json} download="cityfix-sarajevo.json" className="btn-secondary">
            Download all reports (JSON)
          </a>
        </li>
      </ul>
      <p className="mt-4 text-sm text-muted">Privacy: reporter names and comments are never included in the download.</p>
    </section>
  );
}
