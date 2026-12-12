import { randomUUID } from 'node:crypto';

export function newestFirst(a, b) {
  return Date.parse(b.at) - Date.parse(a.at);
}

export function publicNotification(notification, language) {
  const { id, code, title, status, note, at, read } = notification;
  const translation = notification.translations?.[language];
  return {
    id, code, status, at, read,
    title: translation?.title ?? title,
    note: translation?.note ?? note,
  };
}

function makeNotification(report, userId, note, at) {
  const { code, title, status } = report;
  const notification = { id: randomUUID(), userId, code, title, status, note, at, read: false };
  // Only the seed title carries over. New notes stay as written.
  const bsTitle = report.translations?.bs?.title;
  if (bsTitle) notification.translations = { bs: { title: bsTitle } };
  return notification;
}

// Called before the store saves the report, so both changes succeed together.
export function notifyStatusChange(data, report, actor) {
  const { authorId, supporterIds } = report;
  const { note, at } = report.history.at(-1);
  const recipients = new Set([authorId, ...supporterIds]);
  const added = [];
  // Starting from real users skips placeholder supporters and avoids duplicates.
  for (const user of data.users) {
    if (user.id === actor.id) continue;
    const notifyAdmin = actor.role === 'resident' && user.role === 'admin';
    if (recipients.has(user.id) || notifyAdmin) {
      added.push(makeNotification(report, user.id, note, at));
    }
  }

  addNotifications(data, added);
}

export function notifyPhotoRemoval(data, report) {
  const note = 'Your photo was removed because it did not show the problem.';
  addNotifications(data, [makeNotification(report, report.authorId, note, new Date().toISOString())]);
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
