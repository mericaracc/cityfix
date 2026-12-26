import type { Category, Status } from '../types.ts';
import { hasOffensiveWords } from './profanity.ts';

export const categories: Category[] = ['roads', 'garbage', 'streetlights', 'accessibility', 'icy_roads'];
// Also the order of the admin queue: open first, fixed last.
export const statuses: Status[] = ['open', 'in_progress', 'fixed'];

export function isCategory(value: unknown): value is Category {
  return categories.some(category => category === value);
}

export function isStatus(value: unknown): value is Status {
  return statuses.some(status => status === value);
}

export function coordinate(value: unknown, form: boolean) {
  // FormData sends numbers as text. JSON must supply actual numbers.
  if (form) return Number(trimmed(value));
  return typeof value === 'number' ? value : NaN;
}

// The same comma-separated codes work with JSON and multipart photo uploads.
function validChoices(value: unknown, allowed: string[]): value is string {
  if (typeof value !== 'string' || value.length > 100) return false;
  if (!value) return true;
  const choices = value.split(',');
  return choices.every(code => allowed.includes(code)) && new Set(choices).size === choices.length;
}

export function readImpact(fields: Record<string, unknown>) {
  const { affectedGroups = '', accessEffects = '', severity = '' } = fields;
  if (!validChoices(affectedGroups, ['disabled', 'older', 'children', 'strollers', 'other'])) return null;
  if (!validChoices(accessEffects, ['blocked', 'detour', 'fall', 'visibility', 'assistance'])) return null;
  if (typeof severity !== 'string' || !['', 'low', 'medium', 'high', 'critical'].includes(severity)) return null;
  return { affectedGroups, accessEffects, severity };
}

export function reportLocationError(category: string, lat: number, lng: number) {
  if (!isCategory(category)) return 'Invalid category';
  if (!Number.isFinite(lat) || lat < 43.82 || lat > 43.88 ||
      !Number.isFinite(lng) || lng < 18.30 || lng > 18.45) {
    return 'Pick a location inside Sarajevo';
  }
  return null;
}

export function meaningfulTextError(text: string, { minWords }: { minWords: number }) {
  const words = text.match(/\p{L}{2,}/gu) ?? [];
  const letters = text.match(/\p{L}/gu) ?? [];
  const nonSpaces = text.match(/\S/gu) ?? [];
  if (words.length < minWords || letters.length * 2 < nonSpaces.length || /(.)\1{5}/su.test(text)) {
    return minWords === 1
      ? 'Use words in the title, not only numbers or symbols'
      : 'Describe the problem in words (at least 3 words)';
  }
  return null;
}

export function reportError(
  title: string, description: string, category: string, lat: number, lng: number, requestId?: unknown,
) {
  if (requestId !== undefined && (typeof requestId !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(requestId))) {
    return 'Invalid request';
  }
  if (title.length < 5 || title.length > 80) {
    return 'Title must be between 5 and 80 characters';
  }
  if (description.length < 10 || description.length > 1000) {
    return 'Description must be between 10 and 1000 characters';
  }
  return meaningfulTextError(title, { minWords: 1 }) ||
    meaningfulTextError(description, { minWords: 3 }) ||
    (hasOffensiveWords(title + ' ' + description) ? 'Please remove offensive words from the report' : null) ||
    reportLocationError(category, lat, lng);
}

// Form fields can be missing or not text; treat those as an empty string.
export function trimmed(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

// Tracking codes are case-insensitive: " cf-abc123 " and "CF-ABC123" are the same report.
export function normalizeCode(value: unknown) {
  return trimmed(value).toUpperCase();
}

export function normalizeEmail(email: unknown) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function registrationError(name: string, email: string, password: unknown) {
  if (name.length < 2 || name.length > 60) {
    return 'Name must be between 2 and 60 characters';
  }
  if (hasOffensiveWords(name)) {
    return 'Choose a name without offensive words';
  }
  // 254 characters is the longest valid email address.
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Enter a valid email address';
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72 ||
      !/\p{L}/u.test(password) || !/[0-9]/.test(password)) {
    return 'Password must be 8 to 72 characters and include a letter and a digit';
  }
  return null;
}

export function loginError(email: string, password: unknown, portal: unknown) {
  if (!email || typeof password !== 'string' || !password) {
    return 'Email and password are required';
  }
  // A huge email would fill the failed-attempt counter, and a huge password would
  // make scrypt hash megabytes of input, so both are capped before anything else.
  if (email.length > 254 || password.length > 1000) {
    return 'Email or password is too long';
  }
  if (portal !== 'resident' && portal !== 'admin') {
    return 'Choose the resident or admin portal';
  }
  return null;
}
