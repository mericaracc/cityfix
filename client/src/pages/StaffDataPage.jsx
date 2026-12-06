import useDocumentTitle from '../hooks/useDocumentTitle.js';
import OpenDataDownloads from '../components/OpenDataDownloads.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Staff portal: the open data downloads, the same files residents get from the dashboard.
export default function StaffDataPage() {
  useDocumentTitle('Open data');
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Open data export">Download every report as a spreadsheet or JSON file, for council briefings or your own analysis.</PageHeader>
      <OpenDataDownloads />
    </div>
  );
}
