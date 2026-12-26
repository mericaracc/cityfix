import { db, testing } from '../src/database/connection.ts';
import type {
  Notification, Report, Snapshot, StatusChange, User,
} from '../src/types.ts';

if (!testing) throw new Error('Run database tests with npm test');

// Rebuild the seed's JSON shape so tests can check what was actually stored.
export function snapshot(): Snapshot {
  const users = db.prepare('SELECT * FROM users ORDER BY id').all() as User[];
  const reports = db.prepare('SELECT * FROM reports ORDER BY createdAt DESC, id').all() as Report[];
  const notifications = db.prepare('SELECT * FROM notifications ORDER BY at DESC, id DESC')
    .all() as Notification[];

  return {
    users,
    reports: reports.map(report => {
      const { titleBs, descriptionBs, photoStatus, fixedAt, requestId, ...fields } = report;
      const history = db.prepare('SELECT * FROM statusChanges WHERE reportId = ? ORDER BY at, id')
        .all(report.id) as StatusChange[];
      const supports = db.prepare('SELECT userId FROM supports WHERE reportId = ?')
        .all(report.id) as { userId: string }[];
      const votes = db.prepare('SELECT userId FROM stillBrokenVotes WHERE reportId = ?')
        .all(report.id) as { userId: string }[];
      // Natural order puts seed-2 before seed-10.
      const supporterIds = supports.map(row => row.userId);
      supporterIds.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
      return {
        ...fields,
        ...(fixedAt && { fixedAt }),
        ...(requestId && { requestId }),
        ...(photoStatus && { photoStatus }),
        ...(titleBs && descriptionBs && { translations: { bs: { title: titleBs, description: descriptionBs } } }),
        supporterIds,
        stillBrokenIds: votes.map(row => row.userId).sort(),
        history: history.map(({ status, at, note, noteBs, byId, byName, byRole }) => ({
          status, at, note,
          ...(noteBs && { translations: { bs: { note: noteBs } } }),
          ...(byId && byName && byRole && { by: { id: byId, name: byName, role: byRole } }),
        })),
      };
    }),
    notifications: notifications.map(({ titleBs, noteBs, ...item }) => ({
      ...item, read: item.read === 1,
      ...(titleBs && { translations: { bs: { title: titleBs, ...(noteBs && { note: noteBs }) } } }),
    })),
  };
}
