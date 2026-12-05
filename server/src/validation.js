import { CATEGORIES, LIMITS, SORT_OPTIONS, STATUSES } from './constants.js';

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

/** Validates the fields of a new issue and returns the cleaned values. */
export function parseIssueInput(body = {}) {
  const input = {
    title: cleanText(body.title),
    description: cleanText(body.description),
    category: cleanText(body.category),
    district: cleanText(body.district),
    address: cleanText(body.address),
    reporterName: cleanText(body.reporterName),
  };
  throwIfInvalid({
    title: checkLength(input.title, LIMITS.title),
    description: checkLength(input.description, LIMITS.description),
    category: checkOneOf(input.category, CATEGORIES),
    district: checkLength(input.district, LIMITS.district),
    address: checkLength(input.address, LIMITS.address),
    reporterName: checkLength(input.reporterName, LIMITS.name),
  });
  return { ...input, reporterName: input.reporterName || 'Anonymous' };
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

/** Validates an admin status change and returns the cleaned values. */
export function parseStatusChange(body = {}) {
  const status = cleanText(body.status);
  const note = cleanText(body.note);
  throwIfInvalid({
    status: checkOneOf(status, STATUSES),
    note: checkLength(note, LIMITS.statusNote),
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
    sort: checkOneOf(filters.sort, SORT_OPTIONS),
  });
  return filters;
}
