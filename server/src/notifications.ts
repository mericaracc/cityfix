import { randomUUID } from 'node:crypto';
import { db } from './database.ts';
import type { Actor, Language, Notification, Report } from './types.ts';

export function publicNotification(notification: Notification, language: Language = 'en') {
  const { id, code, title, status, note, at, titleBs, noteBs } = notification;
  return {
    id, code, status, at, read: notification.read === 1,
    title: language === 'bs' ? titleBs ?? title : title,
    note: language === 'bs' ? noteBs ?? note : note,
  };
}

export function insertNotification(item: Notification) {
  db.prepare(`INSERT INTO notifications (id, userId, code, title, titleBs, status, note, noteBs, at, read)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(item.id, item.userId, item.code, item.title, item.titleBs, item.status,
      item.note, item.noteBs, item.at, item.read);
}

function notify(report: Report, userId: string, note: string, at: string, noteBs: string | null = null) {
  // Only system messages have translations. Staff notes stay as written.
  const { code, title, titleBs, status } = report;
  insertNotification({ id: randomUUID(), userId, code, title, titleBs, status, note, noteBs, at, read: 0 });

  // Keep only the 50 newest notifications of this person.
  const rows = db.prepare('SELECT id FROM notifications WHERE userId = ? ORDER BY at DESC, id DESC')
    .all(userId) as { id: string }[];
  for (const old of rows.slice(50)) {
    db.prepare('DELETE FROM notifications WHERE id = ?').run(old.id);
  }
}

function followers(report: Report) {
  return db.prepare('SELECT userId FROM follows WHERE neighborhood = ?')
    .all(report.neighborhood) as { userId: string }[];
}

export function notifyNewReport(report: Report) {
  for (const { userId } of followers(report)) {
    if (userId !== report.authorId) {
      notify(report, userId, 'New report · ' + report.neighborhood, report.createdAt,
        'Nova prijava · ' + report.neighborhood);
    }
  }
}

export function notifyStatusChange(report: Report, actor: Actor, note: string, at: string) {
  // Supporters, the author and, when a resident acted, the staff. A Set lists each person once.
  const recipients = new Set<string>();
  for (const row of followers(report)) recipients.add(row.userId);
  const supporters = db.prepare('SELECT userId FROM supports WHERE reportId = ?').all(report.id) as { userId: string }[];
  for (const row of supporters) recipients.add(row.userId);
  if (report.authorId) recipients.add(report.authorId);
  if (actor.role === 'resident') {
    const admins = db.prepare('SELECT id FROM users WHERE role = ?').all('admin') as { id: string }[];
    for (const row of admins) recipients.add(row.id);
  }
  recipients.delete(actor.id);

  for (const userId of recipients) {
    // Demo supporters (password "!") cannot sign in, so they get nothing.
    const user = db.prepare('SELECT passwordHash FROM users WHERE id = ?').get(userId) as
      { passwordHash: string } | undefined;
    if (user && user.passwordHash !== '!') notify(report, userId, note, at);
  }
}

export function notifyPhotoRemoval(report: Report) {
  if (!report.authorId) return;
  const note = 'Your photo was removed because it did not show the problem.';
  notify(report, report.authorId, note, new Date().toISOString());
}
