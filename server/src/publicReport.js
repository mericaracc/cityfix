export const reportNotFound = { error: 'No report with this tracking code' };

// List public fields explicitly so new private fields stay private by default.
export function publicReport(report, user) {
  const {
    id, code, title, description, category, status, neighborhood, lat, lng,
    createdAt, history, supporterIds, authorId, stillBrokenIds = [],
  } = report;
  const result = {
    id, code, title, description, category, status, neighborhood, lat, lng,
    createdAt, history, supporters: supporterIds.length, stillBroken: stillBrokenIds.length,
    photo: report.photo ?? null, afterPhoto: report.afterPhoto ?? null,
  };
  if (user) {
    result.supportedByMe = supporterIds.includes(user.id);
    result.stillBrokenByMe = stillBrokenIds.includes(user.id);
    // Tell people which reports are their own without revealing who wrote the others.
    result.isMine = authorId === user.id;
  }
  return result;
}
