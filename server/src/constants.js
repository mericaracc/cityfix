// Domain values and input limits from SPEC.md.
// The client has its own copy in client/src/constants.js: keep the two in sync.
export const CATEGORIES = ['road', 'garbage', 'streetlight', 'accessibility', 'other'];
export const STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
export const SORT_OPTIONS = ['newest', 'oldest', 'upvotes'];

/** Allowed text length (after trimming) for every user-entered field. */
export const LIMITS = {
  title: { min: 5, max: 100 },
  description: { min: 10, max: 1000 },
  district: { min: 2, max: 60 },
  address: { min: 3, max: 150 },
  name: { min: 0, max: 60 }, // reporter and comment author; empty means "Anonymous"
  comment: { min: 1, max: 500 },
  statusNote: { min: 0, max: 200 },
};
