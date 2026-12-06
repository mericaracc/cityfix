import {
  CATEGORIES,
  DISTRICT_IDS,
  EMAIL_PATTERN,
  LIMITS,
  MIN_PASSWORD_LENGTH,
  NEARBY,
  SARAJEVO_BOUNDS,
  SORT_OPTIONS,
  STATUSES,
} from './constants.js';

/** Thrown for invalid user input; the error handler turns it into a 400 response. */
export class ValidationError extends Error {
  /** @param {Record<string, string>} details - one message per invalid field */
  constructor(details) {
    super('Validation failed');
    this.details = details;
  }
}

/** Trims strings; anything else (missing field, number, array) becomes ''. */
function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Returns an error message, or null when the length is within the limit's [min, max]. */
function checkLength(value, { min, max }) {
  if (min > 0 && value.length === 0) return 'This field is required';
  if (value.length < min) return `Must be at least ${min} characters`;
  if (value.length > max) return `Must be at most ${max} characters`;
  return null;
}

/** Returns an error message, or null when the value is one of the allowed options. */
function checkOneOf(value, options) {
  return options.includes(value) ? null : `Must be one of: ${options.join(', ')}`;
}

/** True when a coordinate field was not sent (or sent empty). */
function isBlank(value) {
  return value === undefined || value === null || value === '';
}

/** True when the number lies in [min, max]; NaN is never inside. */
function isInRange(value, { min, max }) {
  return value >= min && value <= max;
}

/**
 * Reads the optional map pin. Multipart forms send `lat` and `lng` as two text
 * fields; JSON bodies may send `location: { lat, lng }`.
 * Returns { location, error }: location is { lat, lng } or null (no pin).
 */
function parseLocation(body) {
  const raw = body.location === undefined ? { lat: body.lat, lng: body.lng } : body.location;
  if (raw === null) return { location: null, error: null };
  if (typeof raw !== 'object') return { location: null, error: 'Must be an object with lat and lng' };

  const hasLat = !isBlank(raw.lat);
  const hasLng = !isBlank(raw.lng);
  if (!hasLat && !hasLng) return { location: null, error: null };
  if (hasLat !== hasLng) return { location: null, error: 'Send both lat and lng, or neither' };

  // Number() turns multipart text like "43.85" into a number; bad text becomes NaN.
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  if (!isInRange(lat, SARAJEVO_BOUNDS.lat) || !isInRange(lng, SARAJEVO_BOUNDS.lng)) {
    return { location: null, error: 'Must be a point inside Sarajevo' };
  }
  return { location: { lat, lng }, error: null };
}

/**
 * Throws one ValidationError listing every invalid field, so the form can
 * show all problems at once instead of one per submit.
 */
function throwIfInvalid(checks) {
  const details = {};
  for (const [field, message] of Object.entries(checks)) {
    if (message) details[field] = message;
  }
  if (Object.keys(details).length > 0) throw new ValidationError(details);
}

/**
 * Validates the fields of a new issue and returns the cleaned values.
 * `defaultName` replaces an empty reporter name: the signed-in user's name, or "Anonymous".
 */
export function parseIssueInput(body = {}, defaultName = 'Anonymous') {
  const input = {
    title: cleanText(body.title),
    description: cleanText(body.description),
    category: cleanText(body.category),
    district: cleanText(body.district),
    address: cleanText(body.address),
    reporterName: cleanText(body.reporterName),
  };
  const { location, error: locationError } = parseLocation(body);
  throwIfInvalid({
    title: checkLength(input.title, LIMITS.title),
    description: checkLength(input.description, LIMITS.description),
    category: checkOneOf(input.category, CATEGORIES),
    district: checkOneOf(input.district, DISTRICT_IDS),
    address: checkLength(input.address, LIMITS.address),
    location: locationError,
    reporterName: checkLength(input.reporterName, LIMITS.name),
  });
  return { ...input, location, reporterName: input.reporterName || defaultName };
}

/** Validates a new comment and returns the cleaned values. */
export function parseCommentInput(body = {}) {
  const author = cleanText(body.author);
  const text = cleanText(body.text);
  throwIfInvalid({
    author: checkLength(author, LIMITS.name),
    text: checkLength(text, LIMITS.comment),
  });
  return { author: author || 'Anonymous', text };
}

/**
 * Validates an admin status change and returns the cleaned values.
 * `hasAfterPhoto` is true when an "after" photo was uploaded with the change:
 * that is only allowed when the problem is marked as resolved.
 */
export function parseStatusChange(body = {}, hasAfterPhoto = false) {
  const status = cleanText(body.status);
  const note = cleanText(body.note);
  throwIfInvalid({
    status: checkOneOf(status, STATUSES),
    note: checkLength(note, LIMITS.statusNote),
    afterPhoto: hasAfterPhoto && status !== 'resolved' ? 'An after photo can only be added when the status is resolved' : null,
  });
  return { status, note: note || 'Status updated' };
}

/** Validates the list filters. Empty values mean "no filter"; sort defaults to newest. */
export function parseListQuery(query = {}) {
  const filters = {
    category: cleanText(query.category),
    status: cleanText(query.status),
    district: cleanText(query.district),
    q: cleanText(query.q),
    sort: cleanText(query.sort) || 'newest',
  };
  throwIfInvalid({
    category: filters.category && checkOneOf(filters.category, CATEGORIES),
    status: filters.status && checkOneOf(filters.status, STATUSES),
    district: filters.district && checkOneOf(filters.district, DISTRICT_IDS),
    sort: checkOneOf(filters.sort, SORT_OPTIONS),
  });
  return filters;
}

/** Validates the "nearby" search: a required point inside Sarajevo and an optional radius in metres. */
export function parseNearbyQuery(query = {}) {
  const { location, error: locationError } = parseLocation({ lat: query.lat, lng: query.lng });
  const radiusText = cleanText(query.radius);
  const radius = radiusText ? Number(radiusText) : NEARBY.defaultRadius;
  const { min, max } = NEARBY.radius;
  throwIfInvalid({
    location: locationError || (location ? null : 'lat and lng are required'),
    radius: isInRange(radius, NEARBY.radius) ? null : `Must be a number of metres from ${min} to ${max}`,
  });
  return { location, radius };
}

/** Emails are compared and stored trimmed and lower-case, so "Emir@X.ba" and "emir@x.ba" are one account. */
function cleanEmail(value) {
  return cleanText(value).toLowerCase();
}

/** Passwords are taken exactly as typed (not trimmed): spaces may be part of a password. */
function cleanPassword(value) {
  return typeof value === 'string' ? value : '';
}

/** Validates a new account and returns the cleaned values. */
export function parseRegisterInput(body = {}) {
  const name = cleanText(body.name);
  const email = cleanEmail(body.email);
  const password = cleanPassword(body.password);
  throwIfInvalid({
    name: checkLength(name, LIMITS.userName),
    email: EMAIL_PATTERN.test(email) ? null : 'Must be a valid email address',
    password: password.length >= MIN_PASSWORD_LENGTH ? null : `Must be at least ${MIN_PASSWORD_LENGTH} characters`,
  });
  return { name, email, password };
}

/**
 * Cleans the sign-in fields. No validation errors here on purpose: any wrong
 * input simply fails to sign in with the same 401 as a wrong password.
 */
export function parseLoginInput(body = {}) {
  return { email: cleanEmail(body.email), password: cleanPassword(body.password) };
}
