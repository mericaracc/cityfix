export const categories = ['roads', 'garbage', 'streetlights', 'accessibility'];

export function reportLocationError(category, lat, lng) {
  if (!categories.includes(category)) return 'Invalid category';
  if (!Number.isFinite(lat) || lat < 43.82 || lat > 43.88 ||
      !Number.isFinite(lng) || lng < 18.30 || lng > 18.45) {
    return 'Pick a location inside Sarajevo';
  }
  return null;
}

export function meaningfulTextError(text, { minWords }) {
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

export function reportError(title, description, category, lat, lng, requestId) {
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
    reportLocationError(category, lat, lng);
}

// Form fields can be missing or not text; treat those as an empty string.
export function trimmed(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Tracking codes are case-insensitive: " cf-abc123 " and "CF-ABC123" are the same report.
export function normalizeCode(value) {
  return trimmed(value).toUpperCase();
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function registrationError(name, email, password) {
  if (name.length < 2 || name.length > 60) {
    return 'Name must be between 2 and 60 characters';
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

export function loginError(email, password, portal) {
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
