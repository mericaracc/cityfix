// Domain values shared by every page. Keep in sync with SPEC.md and the server.

export const CATEGORIES = [
  { id: 'road', label: 'Damaged road', hint: 'Potholes, cracked pavement, broken kerbs' },
  { id: 'garbage', label: 'Garbage', hint: 'Overflowing bins, dumped waste, litter' },
  { id: 'streetlight', label: 'Broken streetlight', hint: 'Dark streets, flickering or fallen lamps' },
  { id: 'accessibility', label: 'Accessibility', hint: 'Blocked ramps, missing curb cuts, broken lifts' },
  { id: 'other', label: 'Other', hint: 'Anything else that makes the city less safe or clean' },
];

// Full Tailwind class strings are written out so the Tailwind build can find them.
export const STATUSES = [
  { id: 'open', label: 'Open', badgeClass: 'bg-sky-50 text-sky-900 border-sky-300', barClass: 'bg-sky-600' },
  { id: 'in_progress', label: 'In progress', badgeClass: 'bg-amber-50 text-amber-900 border-amber-300', barClass: 'bg-amber-500' },
  { id: 'resolved', label: 'Resolved', badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300', barClass: 'bg-emerald-600' },
  { id: 'rejected', label: 'Rejected', badgeClass: 'bg-slate-100 text-slate-800 border-slate-300', barClass: 'bg-slate-500' },
];

export const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'upvotes', label: 'Most supported' },
];

// Suggestions for the district field; any district name is accepted.
export const DISTRICTS = ['Old Town', 'Riverside', 'Hillcrest', 'Market Square', 'University Quarter', 'Northgate'];

export function categoryLabel(id) {
  return CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

export function findStatus(id) {
  return STATUSES.find((status) => status.id === id) ?? STATUSES[0];
}

// Same limits the server validates (server/src/constants.js); keep the two in sync.
export const LIMITS = {
  title: { min: 5, max: 100 },
  description: { min: 10, max: 1000 },
  district: { min: 2, max: 60 },
  address: { min: 3, max: 150 },
  reporterName: { max: 60 },
  comment: { min: 1, max: 500 },
  statusNote: { max: 200 },
  photoBytes: 3 * 1024 * 1024,
};

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Keys for data kept in the visitor's browser.
export const STORAGE_KEYS = {
  myReports: 'cityfix.myReports',
  upvoted: 'cityfix.upvoted',
  adminToken: 'cityfix.adminToken',
};
