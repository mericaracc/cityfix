// Domain values shared by every page. Keep in sync with SPEC.md and the server.

// `letter` is drawn inside map markers so the category is readable without colour.
export const CATEGORIES = [
  { id: 'road', label: 'Damaged road', letter: 'R', hint: 'Potholes, cracked pavement, broken kerbs' },
  { id: 'garbage', label: 'Garbage', letter: 'G', hint: 'Overflowing bins, dumped waste, litter' },
  { id: 'streetlight', label: 'Broken streetlight', letter: 'L', hint: 'Dark streets, flickering or fallen lamps' },
  { id: 'accessibility', label: 'Accessibility', letter: 'A', hint: 'Blocked ramps, missing curb cuts, broken lifts' },
  { id: 'other', label: 'Other', letter: 'O', hint: 'Anything else that makes the city less safe or clean' },
];

// Full Tailwind class strings are written out so the Tailwind build can find them.
// badgeClass: light tint + dark text + soft border for the rounded status pills (AA contrast).
// markerClass colours the map marker; its text colour keeps the letter readable (AA contrast).
export const STATUSES = [
  {
    id: 'open',
    label: 'Open',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    barClass: 'bg-sky-600',
    markerClass: 'bg-sky-700 text-white',
  },
  {
    id: 'in_progress',
    label: 'In progress',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
    markerClass: 'bg-amber-400 text-ink',
  },
  {
    id: 'resolved',
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    barClass: 'bg-emerald-600',
    markerClass: 'bg-emerald-700 text-white',
  },
  {
    id: 'rejected',
    label: 'Rejected',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    barClass: 'bg-slate-500',
    markerClass: 'bg-slate-600 text-white',
  },
];

// District states on the city status page (computed by the server, see SPEC v5 A).
// Shown as icon + word + colour, never by colour alone.
export const DISTRICT_STATES = [
  { id: 'needs_attention', label: 'Needs attention', badgeClass: 'bg-rose-50 text-rose-800 border-rose-200' },
  { id: 'in_hand', label: 'In hand', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'clear', label: 'Clear', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
];

export function findDistrictState(id) {
  return DISTRICT_STATES.find((state) => state.id === id) ?? DISTRICT_STATES[1];
}

export const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'upvotes', label: 'Most supported' },
];

// Sarajevo districts. Copy of the server list (server/src/constants.js): the API
// stores and filters by `id`, the UI always shows `label`.
export const DISTRICTS = [
  { id: 'stari-grad', label: 'Stari Grad' },
  { id: 'centar', label: 'Centar' },
  { id: 'novo-sarajevo', label: 'Novo Sarajevo' },
  { id: 'novi-grad', label: 'Novi Grad' },
  { id: 'ilidza', label: 'Ilidža' },
  { id: 'vogosca', label: 'Vogošća' },
];

// Copy of the server bounds: a pin outside this box is rejected by the API.
export const SARAJEVO_BOUNDS = {
  lat: { min: 43.78, max: 43.92 },
  lng: { min: 18.2, max: 18.5 },
};

// Leaflet expects [[south, west], [north, east]]. Padded a little so pins near
// the edge are not stuck against the side of the map.
export const MAP_MAX_BOUNDS = [
  [SARAJEVO_BOUNDS.lat.min - 0.03, SARAJEVO_BOUNDS.lng.min - 0.05],
  [SARAJEVO_BOUNDS.lat.max + 0.03, SARAJEVO_BOUNDS.lng.max + 0.05],
];
export const MAP_CENTER = [43.8563, 18.4131]; // Baščaršija / city centre
export const MAP_ZOOM = 13;

export function categoryLabel(id) {
  return CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

export function categoryLetter(id) {
  return CATEGORIES.find((category) => category.id === id)?.letter ?? '?';
}

// Unknown ids (e.g. very old data) are shown as they are rather than hidden.
export function districtLabel(id) {
  return DISTRICTS.find((district) => district.id === id)?.label ?? id;
}

export function isInsideSarajevo({ lat, lng }) {
  const bounds = SARAJEVO_BOUNDS;
  return lat >= bounds.lat.min && lat <= bounds.lat.max && lng >= bounds.lng.min && lng <= bounds.lng.max;
}

export function findStatus(id) {
  return STATUSES.find((status) => status.id === id) ?? STATUSES[0];
}

// Same limits the server validates (server/src/constants.js); keep the two in sync.
export const LIMITS = {
  title: { min: 5, max: 100 },
  description: { min: 10, max: 1000 },
  address: { min: 3, max: 150 },
  reporterName: { max: 60 },
  comment: { min: 1, max: 500 },
  statusNote: { max: 200 },
  accountName: { min: 2, max: 60 },
  password: { min: 8 },
  photoBytes: 3 * 1024 * 1024,
};

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Keys for data kept in the visitor's browser.
export const STORAGE_KEYS = {
  myReports: 'cityfix.myReports',
  upvoted: 'cityfix.upvoted',
  session: 'cityfix.session', // sign-in token (plain string, not JSON)
};
