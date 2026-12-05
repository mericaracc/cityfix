# CityFix — Specification (single source of truth)

CityFix lets citizens report and track urban problems — damaged roads, garbage,
broken streetlights, accessibility issues — so cities become cleaner, safer and
more accessible. Course project (social responsibility web app). All UI text and
docs in **English**.

## Grading constraints that shape every decision
- 30% live presentation + demo → demo must never break: seeded data, one-command start.
- 30% social responsibility → accessibility of the app itself is part of the message.
- 20% code quality, **graded by AI tools** → clean structure, README, validation,
  error handling, tests, no secrets, no dead code, meaningful commits.
- 20% oral questions → **every team member must understand the whole codebase.**
  Prefer the simplest readable solution. No clever abstractions, no extra libraries
  beyond the list below. Short comments explaining *why* where non-obvious.

## Tech stack (only what was covered in class, plus minimal helpers)
- Client: React 18 + Vite + Tailwind CSS v3 + react-router-dom. Plain JS (no TypeScript).
- Server: Node.js + Express (ES modules). `cors`, `multer` (photo upload), `dotenv`.
- Storage: one JSON file `server/data/db.json`, read/written with `fs/promises`
  through a single module (`server/src/store.js`). Writes are serialized (a simple
  promise queue) so concurrent requests cannot corrupt the file.
- Tests: Node built-in `node:test` + `node:assert` (server). Use `supertest` for API tests.
- Root `package.json` with `npm run dev` (runs both via `concurrently`),
  `npm run seed`, `npm test`, `npm run build`, `npm start` (server serves built client).

## Repository layout
```
cityfix/
  package.json            # root scripts (concurrently)
  README.md
  .gitignore              # node_modules, dist, server/data/db.json, server/uploads/*, .env
  docs/STUDY_GUIDE.md     # written at the end: how everything works + likely questions
  server/
    package.json
    .env.example          # PORT=4000, ADMIN_TOKEN=change-me
    src/
      index.js            # starts the server
      app.js              # builds the Express app (exported for tests)
      store.js            # JSON file persistence
      validation.js       # input validation helpers
      routes/issues.js
      routes/stats.js
      config.js           # env + paths in one place
      constants.js        # categories, statuses, length limits
      photos.js           # multer setup, save/delete photo files
      trackingCode.js     # CF-XXXXXX generator
      middleware/requireAdmin.js
      middleware/errorHandler.js
    data/seed.json        # committed demo data
    scripts/seed.js       # seed.json -> db.json, dates shifted so the newest is 2h ago
    uploads/.gitkeep
    test/*.test.js
  client/
    package.json, vite.config.js (proxy /api and /uploads -> :4000), tailwind config
    src/
      main.jsx, App.jsx
      api.js              # every fetch call lives here
      constants.js        # categories, statuses, labels, colors
      pages/  components/  hooks/
```

## Domain
Categories (id → label): `road` Damaged road, `garbage` Garbage, `streetlight`
Broken streetlight, `accessibility` Accessibility, `other` Other.

Statuses: `open` → `in_progress` → `resolved` (also allowed: `rejected`).
Any status may change to any other by an admin; each change is logged.

Issue object:
```json
{
  "id": "string (crypto.randomUUID)",
  "trackingCode": "CF-XXXXXX (6 uppercase alphanumerics, unique)",
  "title": "string 5..100",
  "description": "string 10..1000",
  "category": "road|garbage|streetlight|accessibility|other",
  "district": "string 2..60",
  "address": "string 3..150",
  "photoUrl": "string|null  (/uploads/<file>)",
  "reporterName": "string 0..60 (optional, default 'Anonymous')",
  "status": "open|in_progress|resolved|rejected",
  "upvotes": 0,
  "createdAt": "ISO string",
  "updatedAt": "ISO string",
  "history": [{ "status": "open", "note": "Reported", "at": "ISO" }],
  "comments": [{ "id": "uuid", "author": "string", "text": "1..500", "at": "ISO" }]
}
```
Strings are trimmed. Validation errors → 400 `{ "error": "Validation failed", "details": { field: message } }`.

## REST API (all JSON, prefix `/api`)
| Method | Path | Body / query | Result |
|---|---|---|---|
| GET | `/api/issues` | `?category=&status=&district=&q=&sort=newest\|oldest\|upvotes` | 200 `Issue[]` |
| GET | `/api/issues/:id` | | 200 `Issue` / 404 |
| GET | `/api/issues/track/:code` | | 200 `Issue` / 404 (case-insensitive code) |
| POST | `/api/issues` | `multipart/form-data`: fields above + optional `photo` (jpg/png/webp, ≤ 3 MB) | 201 `Issue` |
| POST | `/api/issues/:id/upvote` | | 200 `{ upvotes }` |
| POST | `/api/issues/:id/comments` | `{ author?, text }` | 201 `Comment` |
| PATCH | `/api/issues/:id/status` | header `x-admin-token`; `{ status, note? }` | 200 `Issue` / 401 / 400 |
| DELETE | `/api/issues/:id` | header `x-admin-token` | 204 (also deletes photo file) |
| GET | `/api/stats` | | 200 `{ total, byStatus:{...}, byCategory:{...}, resolutionRate (0..1), topDistricts:[{district,count}] (top 5) }` |
| GET | `/api/health` | | 200 `{ ok: true }` |

Unknown routes → 404 JSON. Unexpected errors → 500 `{ error: "Internal server error" }`
(stack logged on server only). Multer errors (size/type) → 400.

Upvote abuse is handled on the client (localStorage remembers voted ids); the
server stays simple — say so honestly in the study guide.

## Pages (client)
1. **Home `/`** — hero with the mission, 3 key numbers from `/api/stats`, buttons
   "Report a problem" and "Browse reports", "How it works" (3 steps).
2. **Report `/report`** — accessible form (labels, inline errors, `aria-invalid`,
   `aria-describedby`), category as radio cards, photo preview. On success shows
   the tracking code prominently with a copy button and saves the issue id in
   localStorage ("My reports").
3. **Browse `/issues`** — filters (category, status, district text, search) synced
   to URL query string, sort select, cards with status badge, category, district,
   upvotes, relative date. Empty and loading and error states.
4. **Issue detail `/issues/:id`** — photo, info, status timeline (history),
   "Me too" upvote button (once per browser), comments list + form.
5. **Track `/track`** — enter tracking code → shows the issue; also lists "My reports"
   from localStorage.
6. **Dashboard `/dashboard`** — stats: totals, resolution rate, per-category and
   per-status bars made with plain divs + Tailwind (no chart library), top districts.
7. **Admin `/admin`** — enter admin token (kept in sessionStorage), table of issues
   with status select + note, delete. 401 → clear token and show message.
8. 404 page.

## Accessibility requirements (part of the social message — demo them)
- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page.
- "Skip to content" link. Visible focus rings. Fully keyboard usable.
- Colour contrast WCAG AA; status never shown by colour alone (text + icon).
- Form errors announced (`role="alert"` / `aria-live="polite"`).
- Images have alt text; decorative icons `aria-hidden`.
- Respects `prefers-reduced-motion`. Text resizes (rem units).
- Responsive down to 360px wide.

## Visual direction
Civic, trustworthy, warm. Primary teal/emerald, neutral slate, amber accent for
"in progress". Rounded cards, generous spacing, Inter/system font. Not a generic
template look — clear hierarchy, real content.

## Seed data
~18 realistic issues across all categories/statuses/districts in a fictional but
believable city ("Riverside" districts: Old Town, Riverside, Hillcrest, Market
Square, University Quarter, Northgate), with histories and a few comments.
No photos needed in seed (photoUrl null) — UI shows a category illustration/icon.

## Out of scope
User accounts, maps, email notifications, real geolocation. (Mention as "future work".)
