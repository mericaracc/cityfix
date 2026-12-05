import { Router } from 'express';
import { EXPORT_FIELDS, toCsv, toExportRecord } from '../export.js';
import { readIssues } from '../store.js';

export const exportRouter = Router();

/** All issues as public records, newest first. */
async function publicRecords() {
  const issues = await readIssues();
  return issues.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toExportRecord);
}

// GET /api/export.json
exportRouter.get('/export.json', async (req, res) => {
  res.json(await publicRecords());
});

// GET /api/export.csv: "attachment" tells the browser to download the file instead of showing it.
exportRouter.get('/export.csv', async (req, res) => {
  res.type('text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="cityfix-sarajevo.csv"');
  res.send(toCsv(await publicRecords(), EXPORT_FIELDS));
});
