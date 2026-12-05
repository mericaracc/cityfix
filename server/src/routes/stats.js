import { Router } from 'express';
import { CATEGORIES, STATUSES } from '../constants.js';
import { readIssues } from '../store.js';

/** Counts how many items have each value, starting every known value at 0. */
function countBy(issues, field, knownValues) {
  const counts = Object.fromEntries(knownValues.map((value) => [value, 0]));
  for (const issue of issues) counts[issue[field]] += 1;
  return counts;
}

/** Summary numbers for the home page and the dashboard. */
export function computeStats(issues) {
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

  return {
    total: issues.length,
    byStatus,
    byCategory: countBy(issues, 'category', CATEGORIES),
    // Share of all reports that are resolved; 0 when there are no reports yet.
    resolutionRate: issues.length === 0 ? 0 : byStatus.resolved / issues.length,
    topDistricts,
  };
}

export const statsRouter = Router();

statsRouter.get('/', async (req, res) => {
  res.json(computeStats(await readIssues()));
});
