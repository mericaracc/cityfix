import { Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { CATEGORIES, STATUSES, categoryLabel, findStatus } from '../constants.js';
import { issueIcon } from '../mapIcons.js';
import CityMap from './CityMap.jsx';
import StatusBadge from './StatusBadge.jsx';

// Zoomed out one step more than the default so all six districts fit on screen.
const OVERVIEW_ZOOM = 12;

// Explains the marker colours and letters in text.
function MapLegend() {
  return (
    <div className="mt-3 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
      <div>
        <h3 className="font-semibold text-ink">Marker colour: status</h3>
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          {STATUSES.map((status) => (
            <li key={status.id} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={`h-3.5 w-3.5 rounded-full ${status.markerClass}`} />
              {status.label}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-ink">Marker letter: category</h3>
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          {CATEGORIES.map((category) => (
            <li key={category.id}>
              <span className="font-extrabold">{category.letter}</span> {category.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// Map view of the browse page. Reports without a pin cannot be drawn, so a line
// of text says how many there are; the list view always shows every report.
export default function IssuesMap({ issues, onShowList }) {
  const pinned = issues.filter((issue) => issue.location);
  const withoutPin = issues.length - pinned.length;

  return (
    <div>
      <p className="mb-3 text-slate-700">
        {withoutPin === 0
          ? 'Every report found has a map pin.'
          : `${withoutPin} of ${issues.length} reports found have no map pin and are only in the list view. `}
        {withoutPin > 0 && (
          <button type="button" onClick={onShowList} className="font-semibold text-teal-800 underline underline-offset-4">
            Show the list
          </button>
        )}
      </p>

      <CityMap label="Map of Sarajevo showing the reports found" zoom={OVERVIEW_ZOOM} className="h-[28rem] sm:h-[34rem]">
        {pinned.map((issue) => (
          <Marker
            key={issue.id}
            position={[issue.location.lat, issue.location.lng]}
            icon={issueIcon(issue)}
            // The title is the marker's accessible name and hover tooltip.
            title={`${issue.title} (${findStatus(issue.status).label}, ${categoryLabel(issue.category)})`}
          >
            <Popup>
              <div className="space-y-2 text-sm">
                <div className="font-bold text-ink">{issue.title}</div>
                <StatusBadge status={issue.status} />
                <div>
                  <Link to={`/issues/${issue.id}`} className="font-semibold underline underline-offset-4">
                    View details
                  </Link>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </CityMap>

      <MapLegend />
    </div>
  );
}
