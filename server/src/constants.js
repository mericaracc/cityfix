// Domain values and input limits from SPEC.md.
// The client has its own copy in client/src/constants.js: keep the two in sync.
export const CATEGORIES = ['road', 'garbage', 'streetlight', 'accessibility', 'other'];
export const STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
export const SORT_OPTIONS = ['newest', 'oldest', 'upvotes'];

/** The six Sarajevo districts. Issues store the id; the client shows the label. */
export const DISTRICTS = [
  { id: 'stari-grad', label: 'Stari Grad' },
  { id: 'centar', label: 'Centar' },
  { id: 'novo-sarajevo', label: 'Novo Sarajevo' },
  { id: 'novi-grad', label: 'Novi Grad' },
  { id: 'ilidza', label: 'Ilidža' },
  { id: 'vogosca', label: 'Vogošća' },
];
export const DISTRICT_IDS = DISTRICTS.map((district) => district.id);

/** A map pin must lie inside this box, which covers all six districts. */
export const SARAJEVO_BOUNDS = {
  lat: { min: 43.78, max: 43.92 },
  lng: { min: 18.2, max: 18.5 },
};

/** "Already reported nearby" search: radius in metres and how many results to return. */
export const NEARBY = {
  defaultRadius: 150,
  radius: { min: 10, max: 1000 },
  maxResults: 5,
  statuses: ['open', 'in_progress'], // only problems that are not fixed or closed yet
};

/** Allowed text length (after trimming) for every user-entered field. */
export const LIMITS = {
  title: { min: 5, max: 100 },
  description: { min: 10, max: 1000 },
  address: { min: 3, max: 150 },
  name: { min: 0, max: 60 }, // reporter and comment author; empty means "Anonymous"
  comment: { min: 1, max: 500 },
  statusNote: { min: 0, max: 200 },
  userName: { min: 2, max: 60 }, // name of a registered account
};

/** Minimum password length for new accounts. */
export const MIN_PASSWORD_LENGTH = 8;

/** Something@something.something without spaces: a sanity check, not a full email validator. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
