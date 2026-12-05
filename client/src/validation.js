import { DISTRICTS, LIMITS, PHOTO_TYPES, isInsideSarajevo } from './constants.js';

function checkLength(value, { min = 0, max }, name) {
  const length = value.trim().length;
  if (length === 0 && min > 0) return `Enter ${name}.`;
  if (length < min) return `${capitalize(name)} must be at least ${min} characters.`;
  if (length > max) return `${capitalize(name)} must be ${max} characters or fewer.`;
  return null;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Mirrors the server rules so people get feedback before submitting.
// The server still validates everything; its messages are shown too.
// `location` is the map pin ({ lat, lng }) or null when no pin was placed.
// Returns an object of field -> message (empty when valid).
export function validateReport(values, location, photo) {
  const errors = {
    // Same order as the form, so the error summary reads top to bottom.
    category: values.category ? null : 'Choose the type of problem.',
    title: checkLength(values.title, LIMITS.title, 'a title'),
    description: checkLength(values.description, LIMITS.description, 'the description'),
    district: DISTRICTS.some((district) => district.id === values.district) ? null : 'Choose the district.',
    address: checkLength(values.address, LIMITS.address, 'the address'),
    location: location && !isInsideSarajevo(location) ? 'Place the pin inside Sarajevo, or remove it.' : null,
    photo: validatePhoto(photo),
    reporterName: checkLength(values.reporterName, LIMITS.reporterName, 'your name'),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

// Also used for the admin's "after" photo, which has the same rules.
export function validatePhoto(file) {
  if (!file) return null;
  if (!PHOTO_TYPES.includes(file.type)) return 'The photo must be a JPG, PNG or WebP image.';
  if (file.size > LIMITS.photoBytes) return 'The photo must be 3 MB or smaller.';
  return null;
}

export function validateComment(text) {
  return checkLength(text, LIMITS.comment, 'a comment');
}
