import { Link, useParams } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { getIssue } from '../api.js';
import { categoryLabel, districtLabel } from '../constants.js';
import { formatDate } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import CityMap from '../components/CityMap.jsx';
import CommentSection from '../components/CommentSection.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Kicker from '../components/Kicker.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import UpvoteButton from '../components/UpvoteButton.jsx';
import { CategoryIcon } from '../components/Icons.jsx';
import { issueIcon } from '../mapIcons.js';

const PHOTO_CLASS = 'aspect-[4/3] w-full border border-ink object-cover';

// A newspaper-style figure: picture, then a short caption under a hairline.
function CaptionedPhoto({ src, caption, alt }) {
  return (
    <figure>
      <img src={src} alt={alt} className={PHOTO_CLASS} />
      <figcaption className="mt-2 border-t border-ink pt-1 font-serif text-sm italic">{caption}</figcaption>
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
        <CaptionedPhoto src={issue.photoUrl} caption="Before" alt={beforeAlt} />
        <CaptionedPhoto src={issue.afterPhotoUrl} caption="After" alt={afterAlt} />
      </div>
    );
  }
  if (issue.afterPhotoUrl) {
    return <CaptionedPhoto src={issue.afterPhotoUrl} caption="After the fix" alt={afterAlt} />;
  }
  if (issue.photoUrl) {
    return <CaptionedPhoto src={issue.photoUrl} caption={`As reported by ${issue.reporterName || 'Anonymous'}`} alt={beforeAlt} />;
  }
  // No photo: a large category icon fills the space (decorative, the category is written in the kicker).
  return (
    <div className="flex h-48 w-full items-center justify-center border border-ink sm:h-64">
      <CategoryIcon category={issue.category} className="h-24 w-24" />
    </div>
  );
}

function IssueFacts({ issue }) {
  const facts = [
    ['Tracking code', <span key="code" className="font-mono font-semibold">{issue.trackingCode}</span>],
    ['District', districtLabel(issue.district)],
    ['Address', issue.address],
    ['Last update', formatDate(issue.updatedAt)],
  ];
  return (
    <dl className="grid gap-x-6 border-y border-ink sm:grid-cols-2">
      {facts.map(([term, value]) => (
        <div key={term} className="py-3">
          <dt className="micro text-muted">{term}</dt>
          <dd className="mt-1 font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// A small still map with the report's pin, shown as a captioned figure.
// The address and district in the facts say the same in text.
function IssueLocationMap({ issue }) {
  const position = [issue.location.lat, issue.location.lng];
  return (
    <section aria-labelledby="location-heading">
      <h2 id="location-heading" className="mb-3 font-serif text-2xl font-bold">
        On the map
      </h2>
      <figure>
        <CityMap
          label={`Map showing where the problem is: ${issue.address}, ${districtLabel(issue.district)}`}
          center={position}
          zoom={16}
          interactive={false}
          className="h-56"
        >
          <Marker position={position} icon={issueIcon(issue)} interactive={false} keyboard={false} />
        </CityMap>
        <figcaption className="mt-2 border-t border-ink pt-1 font-serif text-sm italic">
          {issue.address}, {districtLabel(issue.district)}
        </figcaption>
      </figure>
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
        <h1 className="mb-4 font-serif text-4xl font-bold">{notFound ? 'Report not found' : 'Report details'}</h1>
        {notFound ? (
          <p className="text-lg text-muted">
            This report does not exist or was removed.{' '}
            <Link to="/issues" className="link text-ink">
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
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link to="/issues" className="link text-sm">
        Back to all reports
      </Link>

      {/* Newspaper article head: kicker, headline, byline. */}
      <header className="mt-6 border-t-4 border-double border-ink pt-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Kicker>
            {categoryLabel(issue.category)}, {districtLabel(issue.district)}
          </Kicker>
          <StatusBadge status={issue.status} />
        </div>
        <h1 className="mt-3 max-w-4xl break-words font-serif text-4xl font-bold leading-tight sm:text-6xl">{issue.title}</h1>
        <p className="mt-4 border-y border-rule py-2 text-sm">
          Reported by <span className="font-bold">{issue.reporterName || 'Anonymous'}</span> on{' '}
          <time dateTime={issue.createdAt}>{formatDate(issue.createdAt)}</time>
        </p>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="space-y-10 lg:col-span-8">
          <IssuePicture issue={issue} />
          <section aria-labelledby="description-heading">
            <h2 id="description-heading" className="sr-only">
              Description
            </h2>
            {/* The lede: the reporter's own words, opened with a drop cap. */}
            <p className="max-w-prose whitespace-pre-line font-serif text-xl leading-relaxed first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:text-6xl first-letter:font-bold first-letter:leading-[0.8]">
              {issue.description}
            </p>
          </section>
          <IssueFacts issue={issue} />
          {issue.location && <IssueLocationMap issue={issue} />}
          <CommentSection
            issueId={issue.id}
            comments={issue.comments}
            onCommentAdded={(comment) => setIssue((current) => ({ ...current, comments: [...current.comments, comment] }))}
          />
        </div>

        {/* Sidebar column, separated by a vertical rule on wide screens. */}
        <aside className="space-y-10 lg:col-span-4 lg:border-l lg:border-ink lg:pl-6" aria-label="Support and progress">
          <section aria-labelledby="support-heading">
            <SectionHeading id="support-heading">Does this affect you too?</SectionHeading>
            <p className="mb-4 mt-1 text-muted">Reports with more support are easier for the city to prioritise.</p>
            <UpvoteButton
              issueId={issue.id}
              upvotes={issue.upvotes}
              onUpvoted={(upvotes) => setIssue((current) => ({ ...current, upvotes }))}
            />
          </section>
          <section aria-labelledby="timeline-heading">
            <SectionHeading id="timeline-heading" className="mb-5">
              Progress
            </SectionHeading>
            <StatusTimeline history={issue.history} />
          </section>
        </aside>
      </div>
    </article>
  );
}
