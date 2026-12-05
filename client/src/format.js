const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const dateFormatter = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

const UNITS = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['week', 60 * 60 * 24 * 7],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
];

// "3 days ago", "yesterday", "just now"
export function timeAgo(isoString) {
  const seconds = (new Date(isoString).getTime() - Date.now()) / 1000;
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormatter.format(Math.round(seconds / size), unit);
    }
  }
  return 'just now';
}

export function formatDate(isoString) {
  return dateFormatter.format(new Date(isoString));
}

export function formatPercent(ratio) {
  return `${Math.round(ratio * 100)}%`;
}

// "about 80 m away": rounded to 10 m, because a map pin is never that exact.
export function formatDistance(metres) {
  if (metres < 10) return 'right at this spot';
  return `about ${Math.round(metres / 10) * 10} m away`;
}

// "Saturday, 5 December 2026": the date line under the Home page masthead.
export function formatToday() {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(new Date());
}
