import { Link, useParams } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { getIssue } from '../api.js';
import { districtLabel } from '../constants.js';
import { formatDate } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import CategoryTag from '../components/CategoryTag.jsx';
import CityMap from '../components/CityMap.jsx';
import CommentSection from '../components/CommentSection.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import UpvoteButton from '../components/UpvoteButton.jsx';
import { CategoryIcon } from '../components/Icons.jsx';
import { issueIcon } from '../mapIcons.js';

const PHOTO_CLASS = 'aspect-[4/3] w-full rounded-2xl border border-slate-200 object-cover';

function LabelledPhoto({ src, label, alt }) {
  return (
    <figure>
      <img src={src} alt={alt} className={PHOTO_CLASS} />
      <figcaption className="mt-2 font-semibold">{label}</figcaption>
    </figure>
  );
}

// The reporter's photo, the city's "after" photo once fixed, or both side by side (stacked on mobile).
function IssuePicture({ issue }) {
  const beforeAlt = `Photo of the reported problem: ${issue.title}`;
  const afterAlt = `Photo after the fix: ${issue.title}`;

  if (issue.photoUrl && issue.afterPhotoUrl) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <LabelledPhoto src={issue.photoUrl} label="Before" alt={beforeAlt} />
        <LabelledPhoto src={issue.afterPhotoUrl} label="After" alt={afterAlt} />
      </div>
    );
  }
  if (issue.afterPhotoUrl) {
    return <LabelledPhoto src={issue.afterPhotoUrl} label="After the fix" alt={afterAlt} />;
  }
  if (issue.photoUrl) {
    return <img src={issue.photoUrl} alt={beforeAlt} className={PHOTO_CLASS} />;
  }
  // No photo: a large category icon fills the space (decorative, the category is written next to it).
  return (
    <div className="flex h-48 w-full items-center justify-center rounded-2xl bg-teal-50 text-teal-700 sm:h-64">
      <CategoryIcon category={issue.category} className="h-24 w-24" />
    </div>
  );
}

function IssueFacts({ issue }) {
  const facts = [
    ['Tracking code', <span key="code" className="font-mono font-semibold">{issue.trackingCode}</span>],
    ['District', districtLabel(issue.district)],
    ['Address', issue.address],
    ['Reported by', issue.reporterName || 'Anonymous'],
    ['Reported on', formatDate(issue.createdAt)],
    ['Last update', formatDate(issue.updatedAt)],
  ];
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {facts.map(([term, value]) => (
        <div key={term}>
          <dt className="text-sm text-slate-600">{term}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// A small still map with the report's pin. The address and district above say the same in text.
function IssueLocationMap({ issue }) {
  const position = [issue.location.lat, issue.location.lng];
  return (
    <section aria-labelledby="location-heading">
      <h2 id="location-heading" className="mb-3 text-xl font-bold">
        On the map
      </h2>
      <CityMap
        label={`Map showing where the problem is: ${issue.address}, ${districtLabel(issue.district)}`}
        center={position}
        zoom={16}
        interactive={false}
        className="h-56"
      >
        <Marker position={position} icon={issueIcon(issue)} interactive={false} keyboard={false} />
      </CityMap>
    </section>
  );
}

export default function IssueDetailPage() {
  const { id } = useParams();
  const { data: issue, setData: setIssue, error, loading, reload } = useFetch(() => getIssue(id), [id]);
  useDocumentTitle(issue ? issue.title : 'Report details');

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="sr-only">Report details</h1>
        <LoadingMessage>Loading report…</LoadingMessage>
      </div>
    );
  }

  if (error) {
    const notFound = error.status === 404;
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="mb-4 text-3xl font-extrabold text-harbor">{notFound ? 'Report not found' : 'Report details'}</h1>
        {notFound ? (
          <p className="text-lg text-slate-700">
            This report does not exist or was removed.{' '}
            <Link to="/issues" className="font-semibold text-teal-800 underline underline-offset-4">
              Browse all reports
            </Link>
          </p>
        ) : (
          <ErrorMessage error={error} onRetry={reload} />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link to="/issues" className="text-sm font-semibold text-teal-800 underline underline-offset-4">
        Back to all reports
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <StatusBadge status={issue.status} />
        <CategoryTag category={issue.category} />
      </div>
      <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-harbor sm:text-4xl">{issue.title}</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <IssuePicture issue={issue} />
          <section aria-labelledby="description-heading">
            <h2 id="description-heading" className="text-xl font-bold">
              Description
            </h2>
            <p className="mt-2 whitespace-pre-line text-lg leading-relaxed text-slate-800">{issue.description}</p>
          </section>
          <IssueFacts issue={issue} />
          {issue.location && <IssueLocationMap issue={issue} />}
          <CommentSection
            issueId={issue.id}
            comments={issue.comments}
            onCommentAdded={(comment) => setIssue((current) => ({ ...current, comments: [...current.comments, comment] }))}
          />
        </div>

        <aside className="space-y-6" aria-label="Support and progress">
          <section className="card p-5 sm:p-6" aria-labelledby="support-heading">
            <h2 id="support-heading" className="text-xl font-bold">
              Does this affect you too?
            </h2>
            <p className="mb-4 mt-1 text-slate-700">Reports with more support are easier for the city to prioritise.</p>
            <UpvoteButton
              issueId={issue.id}
              upvotes={issue.upvotes}
              onUpvoted={(upvotes) => setIssue((current) => ({ ...current, upvotes }))}
            />
          </section>
          <section className="card p-5 sm:p-6" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="mb-5 text-xl font-bold">
              Progress
            </h2>
            <StatusTimeline history={issue.history} />
          </section>
        </aside>
      </div>
    </div>
  );
}
