import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { DISTRICTS, NEARBY } from '../constants.js';
import { distanceInMetres } from '../geo.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { deletePhoto, savePhoto, uploadAfterPhoto, uploadPhoto } from '../photos.js';
import { readIssues, updateIssues } from '../store.js';
import { createTrackingCode } from '../trackingCode.js';
import { parseCommentInput, parseIssueInput, parseListQuery, parseNearbyQuery, parseStatusChange } from '../validation.js';

export const issuesRouter = Router();

function sendIssueNotFound(res) {
  res.status(404).json({ error: 'Issue not found' });
}

/** True when the search text appears in any of the issue's text fields (case-insensitive). */
function matchesSearch(issue, search) {
  // The district label ("Ilidža") is searched as well as its id, so people can type the name they see.
  const districtLabel = DISTRICTS.find((district) => district.id === issue.district)?.label;
  const haystack = [issue.title, issue.description, issue.address, issue.district, districtLabel, issue.trackingCode];
  return haystack.join(' ').toLowerCase().includes(search.toLowerCase());
}

/** Comparison functions for Array.sort; ISO date strings sort correctly as text. */
const SORTERS = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  upvotes: (a, b) => b.upvotes - a.upvotes || b.createdAt.localeCompare(a.createdAt),
};

// GET /api/issues?category=&status=&district=&q=&sort=
issuesRouter.get('/', async (req, res) => {
  const { category, status, district, q, sort } = parseListQuery(req.query);
  const issues = (await readIssues())
    .filter((issue) => !category || issue.category === category)
    .filter((issue) => !status || issue.status === status)
    .filter((issue) => !district || issue.district === district)
    .filter((issue) => !q || matchesSearch(issue, q))
    .sort(SORTERS[sort]);
  res.json(issues);
});

// GET /api/issues/nearby?lat=&lng=&radius=
// Unfixed reports close to a map pin, so people can support an existing report instead of
// filing a duplicate. Declared before "/:id", otherwise "nearby" would be treated as an id.
issuesRouter.get('/nearby', async (req, res) => {
  const { location, radius } = parseNearbyQuery(req.query);
  const nearby = (await readIssues())
    .filter((issue) => NEARBY.statuses.includes(issue.status) && issue.location)
    .map((issue) => ({ ...issue, distance: Math.round(distanceInMetres(location, issue.location)) }))
    .filter((issue) => issue.distance <= radius)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, NEARBY.maxResults);
  res.json(nearby);
});

// "/:id" only matches a single path segment, so "/track/:code" cannot clash with it;
// it is declared first anyway so the specific route reads before the generic one.
issuesRouter.get('/track/:code', async (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const issue = (await readIssues()).find((item) => item.trackingCode === code);
  if (!issue) return sendIssueNotFound(res);
  res.json(issue);
});

issuesRouter.get('/:id', async (req, res) => {
  const issue = (await readIssues()).find((item) => item.id === req.params.id);
  if (!issue) return sendIssueNotFound(res);
  res.json(issue);
});

issuesRouter.post('/', uploadPhoto, async (req, res) => {
  const input = parseIssueInput(req.body);
  const photoUrl = req.file ? await savePhoto(req.file) : null;
  const now = new Date().toISOString();

  const issue = await updateIssues((issues) => {
    const newIssue = {
      id: randomUUID(),
      trackingCode: createTrackingCode(issues),
      ...input,
      photoUrl,
      afterPhotoUrl: null,
      status: 'open',
      upvotes: 0,
      createdAt: now,
      updatedAt: now,
      history: [{ status: 'open', note: 'Reported', at: now }],
      comments: [],
    };
    issues.push(newIssue);
    return newIssue;
  });
  res.status(201).json(issue);
});

issuesRouter.post('/:id/upvote', async (req, res) => {
  const issue = await updateIssues((issues) => {
    const found = issues.find((item) => item.id === req.params.id);
    if (found) found.upvotes += 1;
    return found;
  });
  if (!issue) return sendIssueNotFound(res);
  res.json({ upvotes: issue.upvotes });
});

issuesRouter.post('/:id/comments', async (req, res) => {
  const { author, text } = parseCommentInput(req.body);
  const comment = { id: randomUUID(), author, text, at: new Date().toISOString() };

  const issue = await updateIssues((issues) => {
    const found = issues.find((item) => item.id === req.params.id);
    if (found) {
      found.comments.push(comment);
      found.updatedAt = comment.at;
    }
    return found;
  });
  if (!issue) return sendIssueNotFound(res);
  res.status(201).json(comment);
});

// Accepts JSON, or multipart/form-data when an optional `afterPhoto` of the fixed problem is sent.
issuesRouter.patch('/:id/status', requireAdmin, uploadAfterPhoto, async (req, res) => {
  const { status, note } = parseStatusChange(req.body, Boolean(req.file));
  const afterPhotoUrl = req.file ? await savePhoto(req.file) : null;
  const now = new Date().toISOString();
  let replacedPhotoUrl = null; // an older after photo that the new one replaces

  const issue = await updateIssues((issues) => {
    const found = issues.find((item) => item.id === req.params.id);
    if (found) {
      found.status = status;
      found.updatedAt = now;
      found.history.push({ status, note, at: now });
      if (afterPhotoUrl) {
        replacedPhotoUrl = found.afterPhotoUrl;
        found.afterPhotoUrl = afterPhotoUrl;
      }
    }
    return found;
  });
  if (!issue) {
    await deletePhoto(afterPhotoUrl); // nothing to attach it to
    return sendIssueNotFound(res);
  }
  await deletePhoto(replacedPhotoUrl);
  res.json(issue);
});

issuesRouter.delete('/:id', requireAdmin, async (req, res) => {
  const removed = await updateIssues((issues) => {
    const index = issues.findIndex((item) => item.id === req.params.id);
    // splice removes the issue from the array in place and returns it.
    return index === -1 ? undefined : issues.splice(index, 1)[0];
  });
  if (!removed) return sendIssueNotFound(res);
  await deletePhoto(removed.photoUrl);
  await deletePhoto(removed.afterPhotoUrl);
  res.status(204).end();
});
