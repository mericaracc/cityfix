import type { Actor, Language, ReportDetails } from '../types.ts';

export const reportNotFound = { error: 'No report with this tracking code' };

// List public fields explicitly so new private fields stay private by default.
export function publicReport(report: ReportDetails, user?: Actor, language: Language = 'en') {
  const { id, code, category, status, neighborhood, lat, lng, authorId, photo } = report;
  const bs = language === 'bs';
  // Photos saved before review was introduced are already public.
  const photoStatus = photo ? report.photoStatus ?? 'approved' : null;
  const canSeePending = user && (user.id === authorId || user.role === 'admin');
  return {
    id, code, category, status, neighborhood, lat, lng, createdAt: report.createdAt,
    title: bs ? report.titleBs ?? report.title : report.title,
    description: bs ? report.descriptionBs ?? report.description : report.description,
    ...(report.affectedGroups && { affectedGroups: report.affectedGroups }),
    ...(report.accessEffects && { accessEffects: report.accessEffects }),
    ...(report.severity && { severity: report.severity }),
    history: report.history.map(({ status, at, note, noteBs, byName, byRole }) => ({
      status, at, note: bs ? noteBs ?? note : note,
      // Staff can see who changed the status. The public sees only what changed.
      ...(user?.role === 'admin' && byName && byRole ? { by: { name: byName, role: byRole } } : {}),
    })),
    supporters: report.supporters,
    stillBroken: report.stillBroken,
    photo: photoStatus === 'approved' || canSeePending ? photo : null,
    afterPhoto: report.afterPhoto,
    ...(canSeePending ? { photoStatus } : {}),
    ...(user && {
      supportedByMe: report.supportedByMe,
      stillBrokenByMe: report.stillBrokenByMe,
      isMine: authorId === user.id,
    }),
  };
}
