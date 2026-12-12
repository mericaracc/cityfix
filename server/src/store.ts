import { randomInt, randomUUID } from 'node:crypto';
import { isNewAccount } from './auth.ts';
import { prisma } from './db.ts';
import { Prisma, type Report, type User } from './generated/prisma/client.ts';
import { notifyPhotoRemoval, notifyStatusChange } from './notifications.ts';
import type { Actor, Change, NewReport, PublicUser } from './types.ts';

let writes: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>) {
  const result = writes.then(task);
  // The caller still sees the error, but later writes can proceed.
  writes = result.catch(() => {});
  return result;
}

// Count everyone's votes, but fetch only the viewer's own rows.
export function reportDetails(userId?: string) {
  const votes = {
    where: { userId: { in: userId ? [userId] : [] } },
    select: { userId: true },
  };
  return {
    history: { orderBy: [{ at: 'asc' }, { id: 'asc' }] },
    _count: { select: { supports: true, stillBrokenVotes: true } },
    supports: votes,
    stillBrokenVotes: votes,
  } satisfies Prisma.ReportInclude;
}

export async function addUser(user: User) {
  try {
    await prisma.user.create({ data: user });
    return true;
  } catch (error) {
    // The email constraint also protects simultaneous registrations.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return false;
    throw error;
  }
}

function trackingCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'CF-';
  for (let i = 0; i < 6; i++) code += alphabet[randomInt(alphabet.length)];
  return code;
}

export function addReport(fields: NewReport) {
  return enqueue(() => prisma.$transaction(async tx => {
    const { authorId, requestId } = fields;
    const include = reportDetails(authorId);
    // A retry can recover its tracking code even when the quota is full.
    if (requestId !== undefined) {
      const existing = await tx.report.findUnique({
        where: { authorId_requestId: { authorId, requestId } }, include,
      });
      if (existing) return { report: existing, duplicate: true };
    }

    // Only one request can take the last slot in a rolling hour.
    const createdAt = new Date();
    const cutoff = new Date(createdAt.getTime() - 60 * 60 * 1000);
    const recent = await tx.report.count({ where: { authorId, createdAt: { gt: cutoff } } });
    if (recent >= 10) return { limited: true };

    let code = trackingCode();
    while (await tx.report.findUnique({ where: { code }, select: { id: true } })) {
      code = trackingCode();
    }
    const report = await tx.report.create({
      data: {
        ...fields, id: randomUUID(), code, createdAt, status: 'open',
        photoStatus: fields.photo ? 'pending' : null,
        history: { create: { status: 'open', at: createdAt, note: 'Report received' } },
      },
      include,
    });
    return { report, duplicate: false };
  }));
}

async function applyStatusChange(tx: Prisma.TransactionClient, report: Report, actor: Actor, change: Change) {
  const { status, note, afterPhoto } = change;
  const at = new Date();
  const updated = await tx.report.update({
    where: { id: report.id },
    data: {
      status,
      // Reopening resets the repair time but keeps the photo.
      fixedAt: status === 'fixed' ? at : null,
      afterPhoto: afterPhoto ?? report.afterPhoto,
      stillBrokenVotes: { deleteMany: {} },
      history: {
        create: { status, note, at, byId: actor.id, byName: actor.name, byRole: actor.role },
      },
    },
    include: reportDetails(actor.id),
  });
  await notifyStatusChange(tx, updated, actor, note, at);
  return updated;
}

// Read and check the current report inside the same queued transaction as the change.
function withReport<T>(code: string, change: (tx: Prisma.TransactionClient, report: Report) => Promise<T>) {
  return enqueue(() => prisma.$transaction(async tx => {
    const report = await tx.report.findUnique({ where: { code } });
    if (!report) return null;
    return change(tx, report);
  }));
}

export function updateReportStatus(code: string, actor: Actor, change: Change) {
  return withReport(code, async (tx, report) => {
    if (report.status === change.status) return { unchanged: true };
    const replacedPhoto = change.afterPhoto ? report.afterPhoto : null;
    const updated = await applyStatusChange(tx, report, actor, change);
    return { report: updated, replacedPhoto };
  });
}

export function reviewReportPhoto(code: string, action: 'approve' | 'remove', actor: Actor) {
  return withReport(code, async (tx, report) => {
    if (!report.photo || report.photoStatus !== 'pending') return { notPending: true };
    const remove = action === 'remove';
    const updated = await tx.report.update({
      where: { id: report.id },
      data: remove ? { photo: null, photoStatus: null } : { photoStatus: 'approved' },
      include: reportDetails(actor.id),
    });
    if (remove) await notifyPhotoRemoval(tx, report);
    return { report: updated, removedPhoto: remove ? report.photo : null };
  });
}

export function markStillBroken(code: string, actor: PublicUser) {
  return withReport(code, async (tx, report) => {
    if (report.status !== 'fixed') return { notFixed: true };
    const reportId = report.id;
    const votes = await tx.stillBrokenVote.findMany({ where: { reportId } });
    if (!votes.some(vote => vote.userId === actor.id)) {
      // The author may always say their own problem is back.
      const author = actor.id === report.authorId;
      if (!author && isNewAccount(actor)) return { tooNew: true };
      if (author || votes.length >= 1) {
        const reopened = await applyStatusChange(tx, report, actor, {
          status: 'open', note: 'Reopened — residents say it is still broken',
        });
        return { report: reopened };
      }
      await tx.stillBrokenVote.create({ data: { reportId, userId: actor.id } });
    }
    const updated = await tx.report.findUniqueOrThrow({
      where: { id: reportId }, include: reportDetails(actor.id),
    });
    return { report: updated };
  });
}

export function markNotificationsRead(userId: string) {
  return enqueue(() => prisma.notification.updateMany({
    where: { userId, read: false }, data: { read: true },
  }));
}

export function setSupport(code: string, userId: string, support: boolean) {
  return withReport(code, async (tx, report) => {
    if (support && report.authorId === userId) return { forbidden: true };
    const vote = { userId, reportId: report.id };
    // Both operations are safe to repeat, including parallel clicks.
    if (support) await tx.support.createMany({ data: [vote], skipDuplicates: true });
    else await tx.support.deleteMany({ where: vote });
    const supporters = await tx.support.count({ where: { reportId: report.id } });
    return { supporters, supportedByMe: support };
  });
}
