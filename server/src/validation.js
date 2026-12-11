export const categories = ['roads', 'garbage', 'streetlights', 'accessibility'];

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function registrationError(name, email, password) {
  if (name.length < 2 || name.length > 60) {
    return 'Name must be between 2 and 60 characters';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
  if (portal !== 'resident' && portal !== 'admin') {
    return 'Choose the resident or admin portal';
  }
  return null;
}
