import { randomUUID } from 'node:crypto';
import type { Notification, Prisma, Report } from './generated/prisma/client.ts';
import type { Actor, Language } from './types.ts';

export function publicNotification(notification: Notification, language: Language = 'en') {
  const { id, code, title, status, note, at, read, titleBs, noteBs } = notification;
  return {
    id, code, status, at: at.toISOString(), read,
    title: language === 'bs' ? titleBs ?? title : title,
    note: language === 'bs' ? noteBs ?? note : note,
  };
}

function makeNotification(report: Report, userId: string, note: string, at: Date) {
  // Only the seed title carries over. New notes stay as written.
  const { code, title, titleBs, status } = report;
  return { id: randomUUID(), userId, code, title, titleBs, status, note, at };
}

export async function notifyStatusChange(
  tx: Prisma.TransactionClient, report: Report, actor: Actor, note: string, at: Date,
) {
  const recipients: Prisma.UserWhereInput[] = [{ supports: { some: { reportId: report.id } } }];
  if (report.authorId) recipients.push({ id: report.authorId });
  if (actor.role === 'resident') recipients.push({ role: 'admin' });

  // Select each recipient once, excluding the actor and disabled demo supporters.
  const users = await tx.user.findMany({
    where: { OR: recipients, id: { not: actor.id }, passwordHash: { not: '!' } },
    select: { id: true },
  });
  await addNotifications(tx, users.map(user => makeNotification(report, user.id, note, at)));
}

export async function notifyPhotoRemoval(tx: Prisma.TransactionClient, report: Report) {
  if (!report.authorId) return;
  const note = 'Your photo was removed because it did not show the problem.';
  await addNotifications(tx, [makeNotification(report, report.authorId, note, new Date())]);
}

export const newestFirst = [{ at: 'desc' }, { id: 'desc' }] satisfies Prisma.NotificationOrderByWithRelationInput[];

async function addNotifications(tx: Prisma.TransactionClient, added: Prisma.NotificationCreateManyInput[]) {
  if (!added.length) return;
  await tx.notification.createMany({ data: added });
  // Trim only the inboxes that changed, in the same transaction.
  for (const { userId } of added) {
    const old = await tx.notification.findMany({
      where: { userId }, orderBy: newestFirst, skip: 50, select: { id: true },
    });
    if (old.length) {
      await tx.notification.deleteMany({ where: { id: { in: old.map(item => item.id) } } });
    }
  }
}
