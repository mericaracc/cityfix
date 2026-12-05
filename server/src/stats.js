// Pure functions that turn the list of issues into numbers.
// They never read files or the clock themselves: `now` is passed in,
// so the tests can use a fixed date and know the exact answer.
import { CATEGORIES, DISTRICT_IDS, STATUSES } from './constants.js';

const DAY = 24 * 60 * 60 * 1000;

/** An issue that still needs work: reported or being fixed. */
const UNRESOLVED_STATUSES = ['open', 'in_progress'];

/** A district needs attention when its oldest unresolved report has waited this many days. */
export const ATTENTION_AFTER_DAYS = 14;

/** Counts how many items have each value, starting every known value at 0. */
function countBy(issues, field, knownValues) {
  const counts = Object.fromEntries(knownValues.map((value) => [value, 0]));
  for (const issue of issues) counts[issue[field]] += 1;
  return counts;
}

/** Whole days between an ISO date and now (rounded down: 13.9 days is 13). */
export function daysSince(isoDate, now) {
  return Math.floor((now - Date.parse(isoDate)) / DAY);
}

/**
 * When the issue was marked resolved: the latest history step that set `resolved`.
 * Returns an ISO string, or null if the issue was never resolved.
 */
export function resolvedAt(issue) {
  const step = issue.history.findLast((entry) => entry.status === 'resolved');
  return step ? step.at : null;
}

/** Middle value of a list of numbers (average of the two middle ones for an even count); null if empty. */
export function median(numbers) {
  if (numbers.length === 0) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Number of issues created in the window [now - fromDays, now - toDays). */
function createdBetween(issues, now, fromDays, toDays) {
  return issues.filter((issue) => {
    const age = now - Date.parse(issue.createdAt);
    return age >= toDays * DAY && age < fromDays * DAY;
  }).length;
}

/** Summary numbers for the home page and the dashboard. */
export function computeStats(issues, now = Date.now()) {
  const byStatus = countBy(issues, 'status', STATUSES);
  // Keyed by district id (e.g. "stari-grad"); the client shows the label.
  const districtCounts = {};
  for (const issue of issues) {
    districtCounts[issue.district] = (districtCounts[issue.district] || 0) + 1;
  }
  const topDistricts = Object.entries(districtCounts)
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district))
    .slice(0, 5);

  // Days from report to fix, for every resolved issue.
  const daysToResolve = issues
    .filter((issue) => issue.status === 'resolved' && resolvedAt(issue))
    .map((issue) => (Date.parse(resolvedAt(issue)) - Date.parse(issue.createdAt)) / DAY);
  const fixedWithinAWeek = daysToResolve.filter((days) => days <= 7).length;
  const medianDays = median(daysToResolve);

  return {
    total: issues.length,
    byStatus,
    byCategory: countBy(issues, 'category', CATEGORIES),
    // Share of all reports that are resolved; 0 when there are no reports yet.
    resolutionRate: issues.length === 0 ? 0 : byStatus.resolved / issues.length,
    topDistricts,
    newThisWeek: createdBetween(issues, now, 7, 0),
    newPreviousWeek: createdBetween(issues, now, 14, 7),
    // Among resolved issues: the share fixed within 7 days of being reported.
    resolvedWithin7DaysRate: daysToResolve.length === 0 ? 0 : fixedWithinAWeek / daysToResolve.length,
    // Rounded to one decimal, e.g. 6.5 days.
    medianDaysToResolve: medianDays === null ? null : Math.round(medianDays * 10) / 10,
  };
}

/**
 * The city status page: one entry per district, in the order of DISTRICTS.
 * state is "clear" (nothing unresolved), "needs_attention" (a report has waited
 * ATTENTION_AFTER_DAYS or more) or "in_hand" (unresolved, but none waiting that long).
 */
export function computeDistrictStatus(issues, now = Date.now()) {
  return DISTRICT_IDS.map((district) => {
    const inDistrict = issues.filter((issue) => issue.district === district);
    const unresolved = inDistrict.filter((issue) => UNRESOLVED_STATUSES.includes(issue.status));
    const oldestUnresolvedDays =
      unresolved.length === 0 ? null : Math.max(...unresolved.map((issue) => daysSince(issue.createdAt, now)));
    const resolvedLast30Days = inDistrict.filter(
      (issue) => issue.status === 'resolved' && resolvedAt(issue) && now - Date.parse(resolvedAt(issue)) <= 30 * DAY,
    ).length;

    let state = 'in_hand';
    if (unresolved.length === 0) state = 'clear';
    else if (oldestUnresolvedDays >= ATTENTION_AFTER_DAYS) state = 'needs_attention';

    return { district, unresolved: unresolved.length, oldestUnresolvedDays, resolvedLast30Days, state };
  });
}
