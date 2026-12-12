import { after } from 'node:test';
import { testing } from '../src/databaseUrl.ts';
import { prisma } from '../src/db.ts';
import { newestFirst } from '../src/notifications.ts';
import type { Snapshot } from '../src/types.ts';

if (!testing) throw new Error('Run database tests with npm test');
after(() => prisma.$disconnect());

// Rebuild the old JSON shape so tests can check what was actually stored.
export async function snapshot(): Promise<Snapshot> {
  const users = await prisma.user.findMany({ orderBy: { id: 'asc' } });
  const reports = await prisma.report.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    include: {
      history: { orderBy: [{ at: 'asc' }, { id: 'asc' }] },
      supports: true,
      stillBrokenVotes: true,
    },
  });
  const notifications = await prisma.notification.findMany({ orderBy: newestFirst });

  return {
    users: users.map(user => ({ ...user, createdAt: user.createdAt.toISOString() })),
    reports: reports.map(report => {
      const {
        titleBs, descriptionBs, photoStatus, fixedAt, requestId, history, supports, stillBrokenVotes, ...fields
      } = report;
      // Natural order puts seed-2 before seed-10.
      const supporterIds = supports.map(row => row.userId);
      supporterIds.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
      return {
        ...fields, createdAt: report.createdAt.toISOString(),
        ...(fixedAt && { fixedAt: fixedAt.toISOString() }),
        ...(requestId && { requestId }),
        ...(photoStatus && { photoStatus }),
        ...(titleBs && descriptionBs && { translations: { bs: { title: titleBs, description: descriptionBs } } }),
        supporterIds,
        stillBrokenIds: stillBrokenVotes.map(row => row.userId).sort(),
        history: history.map(({ status, at, note, noteBs, byId, byName, byRole }) => ({
          status, at: at.toISOString(), note,
          ...(noteBs && { translations: { bs: { note: noteBs } } }),
          ...(byId && byName && byRole && { by: { id: byId, name: byName, role: byRole } }),
        })),
      };
    }),
    notifications: notifications.map(({ titleBs, noteBs, ...item }) => ({
      ...item, at: item.at.toISOString(),
      ...(titleBs && { translations: { bs: { title: titleBs, ...(noteBs && { note: noteBs }) } } }),
    })),
  };
}
