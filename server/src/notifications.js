import { randomUUID } from 'node:crypto';

export function newestFirst(a, b) {
  return Date.parse(b.at) - Date.parse(a.at);
}

export function publicNotification({ id, code, title, status, note, at, read }) {
  return { id, code, title, status, note, at, read };
}

// Called before the store saves the report, so both changes succeed together.
export function notifyStatusChange(data, report, actor) {
  const { code, title, authorId, supporterIds } = report;
  const { status, note, at } = report.history.at(-1);
  const recipients = new Set([authorId, ...supporterIds]);
  const added = [];
  // Starting from real users skips placeholder supporters and avoids duplicates.
  for (const user of data.users) {
    if (user.id === actor.id) continue;
    const notifyAdmin = actor.role === 'resident' && user.role === 'admin';
    if (recipients.has(user.id) || notifyAdmin) {
      added.push({ id: randomUUID(), userId: user.id, code, title, status, note, at, read: false });
    }
  }

  addNotifications(data, added);
}

export function notifyPhotoRemoval(data, { authorId, code, title, status }) {
  const note = 'Your photo was removed because it did not show the problem.';
  addNotifications(data, [{
    id: randomUUID(), userId: authorId, code, title, status, note, at: new Date().toISOString(), read: false,
  }]);
}

function addNotifications(data, added) {
  const notifications = added.concat(data.notifications ?? []);
  const counts = new Map();
  data.notifications = notifications.sort(newestFirst).filter(({ userId }) => {
    const count = (counts.get(userId) ?? 0) + 1;
    counts.set(userId, count);
    return count <= 50;
  });
}
