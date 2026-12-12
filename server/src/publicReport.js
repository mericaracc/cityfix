export const reportNotFound = { error: 'No report with this tracking code' };

// List public fields explicitly so new private fields stay private by default.
export function publicReport(report, user, language) {
  const {
    id, code, title, description, category, status, neighborhood, lat, lng,
    createdAt, history, supporterIds, authorId, stillBrokenIds = [], photo = null,
  } = report;
  const translation = report.translations?.[language];
  // Photos saved before review was introduced are already public.
  const photoStatus = photo ? report.photoStatus ?? 'approved' : null;
  const canSeePending = user && (user.id === authorId || user.role === 'admin');
  const result = {
    id, code, category, status, neighborhood, lat, lng, createdAt,
    title: translation?.title ?? title,
    description: translation?.description ?? description,
    history: history.map(({ status, at, note, translations, by }) => ({
      status, at, note: translations?.[language]?.note ?? note,
      // Staff can see who changed the status; residents only see what changed.
      ...(user?.role === 'admin' && by ? { by: { name: by.name, role: by.role } } : {}),
    })),
    supporters: supporterIds.length, stillBroken: stillBrokenIds.length,
    photo: photoStatus === 'approved' || canSeePending ? photo : null,
    afterPhoto: report.afterPhoto ?? null,
  };
  if (canSeePending) result.photoStatus = photoStatus;
  if (user) {
    result.supportedByMe = supporterIds.includes(user.id);
    result.stillBrokenByMe = stillBrokenIds.includes(user.id);
    // Tell people which reports are their own without revealing who wrote the others.
    result.isMine = authorId === user.id;
  }
  return result;
}
