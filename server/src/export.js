// Open data: every issue as a flat record, as JSON or CSV.
// Reporter names and comments are left out on purpose (privacy): only facts about the problem are shared.

/** The columns of the export, in order. */
export const EXPORT_FIELDS = [
  'id',
  'trackingCode',
  'title',
  'category',
  'district',
  'status',
  'upvotes',
  'createdAt',
  'updatedAt',
  'lat',
  'lng',
];

/** One issue as a flat object with only the public fields. A missing map pin becomes null. */
export function toExportRecord(issue) {
  return {
    id: issue.id,
    trackingCode: issue.trackingCode,
    title: issue.title,
    category: issue.category,
    district: issue.district,
    status: issue.status,
    upvotes: issue.upvotes,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
    lat: issue.location?.lat ?? null,
    lng: issue.location?.lng ?? null,
  };
}

/**
 * Turns records into CSV text: a header row, then one row per record (RFC 4180).
 * A value that contains a comma, a double quote or a line break is wrapped in
 * double quotes, and every double quote inside it is doubled:  say "hi"  ->  "say ""hi""".
 * null and undefined become an empty cell. Rows end with \r\n, as the standard asks.
 *
 * Text that starts with = + - or @ gets a ' in front. Excel would otherwise run it
 * as a formula (a report titled =HYPERLINK(...) could trick whoever opens the file).
 * Numbers are left alone, so a negative number stays a number.
 */
export function toCsv(records, fields) {
  const cell = (value) => {
    let text = value === null || value === undefined ? '' : String(value);
    if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const rows = [fields, ...records.map((record) => fields.map((field) => record[field]))];
  return rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
