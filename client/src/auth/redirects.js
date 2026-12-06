// Helpers for the "?next=" parameter that brings people back after signing in.

// "/login?next=/my-reports" for the page the visitor is on now.
export function loginPathFor(location) {
  return `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
}

// Only follow paths inside this site: "//evil.example" or "https://…" would leave it.
export function safeNext(next) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
}

// Where to go after signing in (SPEC v7): staff to the staff portal, residents back to ?next=
// or My reports. A staff ?next= (e.g. /staff/queue) is kept; a resident is never sent into /staff.
export function destinationFor(user, next) {
  if (user.role === 'staff') return next?.startsWith('/staff') ? next : '/staff';
  return next && !next.startsWith('/staff') ? next : '/my-reports';
}
