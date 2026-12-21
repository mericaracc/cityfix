# CityFix — Specification (single source of truth)

CityFix lets citizens of **Sarajevo** report and track urban problems — damaged
roads, garbage, broken streetlights, accessibility issues — on a city map, so the
city becomes cleaner, safer and more accessible. Course project (social
responsibility web app). All UI text, code comments and docs in **English**.

This is v8: a clean rewrite (branch `v8-rebuild`). Phase 1 = foundation:
server, design system, home map page, and sign-in for residents and admins.
Reporting, tracking and support flows come in later phases.

## Grading constraints that shape every decision
- 30% live demo → seeded data, one-command start, nothing may break.
- 30% social responsibility → the app itself must be accessible.
- 20% code quality, graded by AI tools → clean structure, validation, error
  handling, tests, no secrets in git, no dead code, meaningful commits.
- 20% oral questions → every team member must understand all of it. Simplest
  readable solution wins. No clever abstractions. Short "why" comments.

## Tech stack (course material only, plus the helpers named here)
- Client: React 18 + Vite 5 + Tailwind CSS v3 + react-router-dom v6, plain JS.
  Map: `maplibre-gl` v6 (vector map, see "Map v2" below). Nothing else.
- Server: Node.js 22+ + Express 4 (ES modules) + `dotenv` + `cookie-parser`.
  Passwords hashed with Node's built-in `crypto.scrypt` (no bcrypt dependency).
- Storage: JSON files in `server/data/`, read/written only through
  `server/src/store.js`, writes serialized by a promise queue.
- Tests: `node:test` + `node:assert` + `supertest` (server); `vitest` + `@testing-library/react` +
  `jsdom` (client, dev-only, phase 15 — the user approved them on 2026-12-12; nothing ships to the browser).
- Lint: ESLint 9 flat config in both packages.

## Repository layout
```
package.json          root scripts (concurrently)
SPEC.md  CLAUDE.md  README.md
server/
  package.json  eslint.config.js  .env.example
  data/seed.json            committed demo data (users + reports)
  data/db.json              runtime copy, git-ignored, created by `npm run seed`
  scripts/seed.js           copies seed.json → db.json (hashes demo passwords)
  src/app.js                builds the Express app (no listen) — used by tests
  src/index.js              loads .env, calls app.listen
  src/store.js              read/write db.json, serialized writes
  src/auth.js               hashPassword, verifyPassword, sessions, middlewares
  src/validation.js         small pure validators
  src/routes/auth.js        /api/auth/*
  src/routes/reports.js     /api/reports
  src/routes/admin.js       /api/admin/*
  test/*.test.js
client/
  package.json  vite.config.js  tailwind.config.js  postcss.config.js  eslint.config.js
  index.html
  src/main.jsx  src/App.jsx  src/index.css  src/api.js  src/categories.js
  src/auth/AuthContext.jsx  src/auth/RequireAuth.jsx
  src/components/  (NavBar, CityMap, ReportCard, CategoryChip, StatusChip, StatsStrip, Field, Button)
  src/pages/       (HomePage, SignInPage, RegisterPage, AdminSignInPage, AdminDashboardPage, AccountPage, NotFoundPage)
```
Root scripts: `npm run install:all`, `npm run dev` (server :4000 + client :5180,
Vite proxies `/api` to :4000), `npm run seed`, `npm test`, `npm run lint`,
`npm run build`, `npm start` (server also serves `client/dist`).

## Domain
**User** `{ id, name, email, role: "resident" | "admin", passwordHash, salt, createdAt }`
- email stored lower-cased and unique. `passwordHash`/`salt` never leave the server.
- Public shape: `{ id, name, email, role }`.

**Report** `{ id, code, title, description, category, status, neighborhood, lat, lng, supporters, createdAt }`
- `code`: `CF-` + 6 uppercase letters/digits (tracking code shown to citizens).
- `category`: `roads | garbage | streetlights | accessibility`.
- `status`: `open | in_progress | fixed`.
- `neighborhood`: one of Baščaršija, Marijin Dvor, Grbavica, Centar, Novo Sarajevo,
  Skenderija, Koševo, Ciglane, Hrasno, Alipašino Polje.
- `lat/lng` inside Sarajevo (lat 43.82–43.88, lng 18.30–18.45).

Seed: 1 admin (`admin@cityfix.ba`), 2 residents, 16 reports spread across the
neighborhoods and all categories/statuses, with realistic English titles
("Deep pothole on Hiseta street"). Demo passwords live only in `seed.json` and
README (demo accounts, not secrets); `seed.js` hashes them into `db.json`.

## Authentication (phase 1 core)
- Session = random 32-byte hex id in an **httpOnly, SameSite=Lax** cookie `cf_session`
  (`secure` when `NODE_ENV=production`), mapped to `{ userId, expiresAt }` in an
  in-memory `Map` (sessions end on server restart — acceptable, explained in docs).
  Lifetime 8 hours.
- Two portals, one login endpoint: the request says which portal it is for. A
  resident cannot sign in through the admin portal and vice versa (403
  `"This account cannot sign in here"`). Wrong email or password → 401 with one
  generic message `"Email or password is incorrect"` (no user enumeration).
- Brute-force guard: 5 failed attempts per email in 15 minutes → 429 for the rest
  of the window (in-memory counter).
- Registration creates **residents only**. Admins exist only from seed.
- Password rules: 8–72 chars, at least one letter and one digit. Name 2–60 chars.
- Middlewares: `requireUser`, `requireAdmin` (401 when not signed in, 403 when wrong role).

## REST API (JSON, prefix `/api`)
Errors are always `{ "error": "<human readable message>" }`.
| Method | Path | Auth | Body / result |
|---|---|---|---|
| POST | /auth/register | – | `{name,email,password}` → 201 `{user}` and signs in |
| POST | /auth/login | – | `{email,password,portal:"resident"\|"admin"}` → 200 `{user}` |
| POST | /auth/logout | – | 204, clears cookie |
| GET | /auth/me | – | 200 `{user}` or 200 `{user:null}` |
| GET | /reports | – | 200 `{reports:[…], stats:{total, fixed, open, inProgress, avgDaysToFix}}` newest first; optional `?category=` |
| GET | /admin/summary | admin | 200 `{counts:{byStatus, byCategory}, users:{residents, admins}}` |
| GET | /health | – | 200 `{ok:true}` |

## Visual direction — "Night map" (chosen design: Codex D)
Reference image: `docs/design/codex-D-night-dashboard.png`.
- Background `#0B1220` (page), panels `#111A2E` at 80% with backdrop blur and
  1px border `#ffffff14`, radius 16px. Text `#E6EDF7`, muted `#94A3B8` (≥4.5:1 on bg).
- Accent / primary button: coral `#FF5A5F` (button text `#0B1220` for contrast).
- Category colors (pins, chips, icons): roads asphalt `#BBC7D8`, garbage amber `#FBBF24`,
  streetlights yellow `#FFF380`, accessibility lavender `#C19DFF`, icy roads ice blue `#7DDCFF`.
- Status chips: open coral, in progress cyan, fixed lime — text label always present
  (color is never the only signal).
- Font: Inter (Google Fonts) with system fallback. Headline two-tone:
  "Report it." white, "Track it. Fix it together." coral.
- Map: CARTO **Dark Matter** tiles (`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`)
  with OSM + CARTO attribution, centered on Sarajevo [43.8563, 18.4131] zoom 13.
  Pins = round neon markers (`L.divIcon`, category color, soft glow, category glyph).
- Home layout (desktop): nav → headline + category chips + stats line → map (≈65%)
  beside "Recent reports" panel (≈35%). Mobile: stacked, map 60vh.
- Accessibility: visible focus ring (2px coral outline), skip link, every input
  has a label, errors announced with `role="alert"`, map has a text alternative
  (the recent reports list), works at 200% zoom, `prefers-reduced-motion` respected.

## Pages (phase 1)
- `/` Home — as above; chips filter the map and list; each card shows category,
  title, neighborhood, status chip, "+N me too", relative time.
- `/signin` — resident sign in (email, password), link to register and to admin portal.
- `/register` — create resident account, then go to `/account`.
- `/account` (resident) — "Hi, <name>" + placeholder "Your reports will appear here".
- `/admin/signin` — admin portal sign in, visually marked "Staff portal".
- `/admin` (admin) — summary cards (counts by status/category, user counts).
- `*` — not found.
NavBar: logo, Map / Report / Track / City status (Report/Track/City status are
disabled "coming soon" items in phase 1), right side "Sign in" or the user's
name + "Sign out"; admins also see "Admin".

## Phase 2 — Report, track, "me too", smaller type
### Data changes
- Report gains `history: [{ status, at, note }]` (oldest first; the first entry is
  `open` "Report received" at `createdAt`) and `authorId` (user id or `null` for seed).
- `supporters` (number) is replaced by `supporterIds: string[]` (user ids). Seed
  fills it with placeholder ids `seed-1 … seed-N` so the demo counts stay. Public
  shape exposes `supporters` (= length) and, when signed in, `supportedByMe`
  (boolean) and `isMine` (boolean) — never the id list or `authorId`.
- Neighborhoods get fixed center points in `server/src/neighborhoods.js`; the server
  sets a new report's `neighborhood` to the nearest center (plain distance math).

### API additions
| Method | Path | Auth | Body / result |
|---|---|---|---|
| POST | /reports | resident | `{title, description, category, lat, lng}` → 201 `{report}` (new `code`, status `open`) |
| GET | /reports/nearby | – | `?lat&lng&category` → 200 `{reports}`: open/in-progress reports of that category within 150 m |
| GET | /reports/mine | resident | 200 `{reports}` the user created, newest first |
| GET | /reports/:code | – | 200 `{report}` incl. `history`; 404 `"No report with this tracking code"`; code is case-insensitive |
| POST | /reports/:code/support | resident | 200 `{supporters, supportedByMe:true}`; idempotent; 403 on own report |
| DELETE | /reports/:code/support | resident | 200 `{supporters, supportedByMe:false}` |
Validation: title 5–80 chars, description 10–1000, category in list, lat/lng inside
the Sarajevo box (400 `"Pick a location inside Sarajevo"`). Admins get 403 on the
resident-only routes ("Staff accounts cannot report or support"). Text is trimmed;
it is rendered as plain text by React (no HTML).
Rate limit: one resident may create at most 10 reports per hour (429).

### Pages
- `/report` (resident; signed-out users see a short explanation + sign-in button
  that returns here after sign-in). Steps on one page: 1) click the map to drop a
  pin (also "Use my location" button; keyboard alternative: neighborhood select
  that moves the pin to its center), 2) category chips, 3) title + description
  with character counters. While a pin + category are set, show "Already reported
  nearby?" cards from `/reports/nearby` with a "Me too" button so people support
  instead of duplicating. Success view: big tracking code, Copy button, links
  "Track this report" and "Report another".
- `/track` — code input (format hint `CF-XXXXXX`); `/track/:code` — report detail:
  title, category, neighborhood, status chip, description, small map with the pin,
  vertical status timeline from `history`, Me too button with count.
- Me too button (ReportCard, track page, nearby cards): signed-out → link to sign in;
  resident → toggles support (optimistic update, rolled back on error); own report →
  disabled "Your report"; admin → hidden. `aria-pressed` reflects state.
- `/account` — "My reports" list (cards link to `/track/:code`) + empty state with a
  "Report a problem" button.
- NavBar: Report and Track become real links; City status stays "coming soon".
  A coral "Report a problem" button on the right for everyone.

### Type scale (the phase-1 text was too big)
Base 16px. Home headline `clamp(1.75rem, 2.4vw, 2.75rem)`; page titles 1.5–1.75rem;
section titles 1.25rem; card title 1rem semibold; meta text 0.875rem; chips
0.9375rem with smaller padding; nav 0.9375rem. Everything else scales from these.
Keep contrast and focus rules; 200% zoom must still work.

## Out of scope (later phases)
Display settings, CSV export.

## Phase 3 — Admin status updates
### Rules
- Statuses: `open`, `in_progress`, `fixed`. An admin may move a report to any
  *other* status (reopening a fixed report is allowed; same status → 400
  `"Report already has this status"`).
- Every change needs a public note, 3–200 chars after trimming (400
  `"Add a short note for the citizen (3–200 characters)"`). The note is what the
  citizen reads on the tracking page, so the UI suggests a default per status:
  in progress "Crew assigned", fixed "Repaired — thank you for reporting",
  open "Reopened for another look".
- The server appends `{ status, at, note }` to `history` and sets `status`.
  Moving to `fixed` sets `fixedAt` = now; moving away from `fixed` removes it
  (so avgDaysToFix stays correct). Writes go through the store queue.
- Staff names are never published in history.

### API additions (admin only: 401 signed out, 403 for residents)
| Method | Path | Body / result |
|---|---|---|
| GET | /admin/reports | `?status=&category=` → 200 `{reports}` public shape; order: open, in_progress, fixed; inside a status most supporters first, then oldest first |
| PATCH | /admin/reports/:code | `{status, note}` → 200 `{report}` with the new history entry; 404 unknown code; 400 bad status/note |
Bad `status`/`category` filter values → 400.

### Admin page `/admin` (replaces the phase-1 summary-only page)
- Top: the existing summary cards (refresh after every change).
- "Report queue": status tabs All / Open / In progress / Fixed with counts, plus a
  category select. Rows (cards on mobile): code (link to `/track/:code`, opens in
  same tab), title, neighborhood, category chip, "+N me too", age ("3d ago"),
  status chip, and an "Update" button.
- "Update" expands an inline panel under that row (only one open at a time):
  radio group for the new status (current one disabled and marked "current"),
  note textarea pre-filled with the suggested text for the chosen status,
  character counter, Save + Cancel. While saving the button is disabled; errors
  in `role="alert"`; on success the row updates in place, the panel closes, a
  polite status message "CF-XXXXXX moved to In progress" is announced, and focus
  returns to that row's Update button.
- Same Night-map look and phase-2 type scale.

## Phase 4 — Photos and the City status page
### Photos (before / after)
- New dependency: `multer` (server) for multipart uploads. Files go to
  `server/uploads/<random uuid>.<ext>` (git-ignored, `.gitkeep` committed) and are
  served at `/uploads/...` with `X-Content-Type-Options: nosniff` and a long cache.
- Accepted: one JPEG, PNG or WebP, max 3 MB. The server checks the file's first
  bytes (magic numbers), not only the browser-sent type; anything else → 400
  `"Photo must be a JPEG, PNG or WebP image up to 3 MB"`. A rejected or failed
  request deletes the uploaded file. Original file names are never used.
- `POST /api/reports` accepts either JSON (as before) or `multipart/form-data` with
  the same fields plus optional `photo`. Report gains `photo` (URL path or `null`).
- `PATCH /api/admin/reports/:code` accepts JSON (as before) or multipart with the
  same fields plus optional `afterPhoto`, allowed only when the new status is
  `fixed` (else 400 `"An after photo can only be added when marking fixed"`).
  Report gains `afterPhoto` (URL path or `null`); moving away from `fixed` keeps
  the after photo but the UI shows it only when status is `fixed`.
- Client: report form gets an optional "Photo (optional)" file input with preview,
  remove button, size/type check before sending (same message), and an alt-text
  hint is not needed because the photo is decorative evidence next to the text
  description (`alt` = "Photo of: <title>"). Admin update panel shows an optional
  "After photo" input only when Fixed is selected. Track page shows the photo; if
  fixed with an after photo, a side-by-side "Before / After" pair (stacked on mobile).
  Report cards show a small photo icon when a photo exists.

### City status page `/status` (public transparency)
- `GET /api/status` → 200 `{ totals:{reports, open, inProgress, fixed}, fixedLast30Days,
  avgDaysToFix, byNeighborhood:[{name, open, inProgress, fixed, avgDaysToFix}],
  byCategory:[{category, open, inProgress, fixed}], topOpen:[5 most supported open
  or in-progress reports, public shape] }`. `avgDaysToFix` is `null` when nothing
  is fixed yet. Neighborhoods are listed in SPEC order, all 10 even if empty.
- Page: title "How Sarajevo is doing", four stat tiles, "Fixed in the last 30 days",
  a per-category stacked bar (plain divs with widths in %, each segment labelled
  with its number; a visually hidden table gives the same data), a neighborhood
  table (sortable is NOT needed), and "Most supported open problems" cards linking
  to `/track/:code`. NavBar "City status" becomes a real link.
- No chart library. Colors follow the status chips; numbers always printed.

## Map v2 — MapLibre vector map (replaces Leaflet everywhere)
Reference prototype: `~/cityfix-design/map-proto/index.html` (outside the repo).
- Library: `maplibre-gl` v6 (ES module import + its CSS). `leaflet` and
  `react-leaflet` are removed. Tiles + style: OpenFreeMap `https://tiles.openfreemap.org/styles/dark`
  (free, no API key); attribution control stays visible (OpenFreeMap, OpenMapTiles, OpenStreetMap).
- One shared module `client/src/map/` holds: style recoloring to the night palette
  (background `#0B1220`, water `#0C3446`, waterway `#22D3EE` at 45% opacity, major
  roads `#3A5078`, minor `#233452`, labels `#8FA3BF` with `#0B1220` halo, parks/
  residential `#0F1A2C`), a 3D building layer (`fill-extrusion`, height from
  `render_height`, color ramp `#17243C`→`#2A3D63`), and a `createPin(category)`
  helper that builds the **same neon category pin with the category glyph icon**
  as before (roads, garbage, streetlights, accessibility) as an HTML element.
- Home map: center [18.412, 43.8565], zoom 14.3, pitch 58, bearing -20. Reports come
  from a clustered GeoJSON source; clusters are drawn as count bubbles (circle +
  symbol layers, coral ring); unclustered reports are shown as HTML pin markers
  (synced with the unclustered features after each map render, as in the MapLibre
  "HTML markers from clustered source" example). Open and in-progress pins get a
  soft pulse ring; fixed pins are dimmed. Clicking a cluster zooms in; clicking a pin
  opens a popup (title + status, built with textContent — never innerHTML with data).
  Category chips filter the source data. "Show on map" flies to the pin and opens it.
  Recenter button keeps working.
- Report page location picker: flat view (pitch 0) for precise placement, click to
  drop a draggable pin of the chosen category (neutral pin before a category is set),
  neighborhood select and "Use my location" move it.
- Track page map: small, pitch 45, the report's pin centered, scroll zoom off.
- Pins are real `<button>` elements with an aria-label ("Roads — <title>, Open"),
  reachable by keyboard; the reports list stays the text alternative.
- `prefers-reduced-motion`: no pulse, `jumpTo` instead of `flyTo`/`easeTo`.
- If the map fails to load (offline), show the existing "Map unavailable — use the
  list" message; the rest of the page keeps working.

## Phase 5 — Notification bell, "Still broken", Bosnian language

### Notifications (server)
- New top-level array in db.json: `notifications: [{ id, userId, code, title, status, note, at, read }]`
  (`title` = report title at that moment, so the bell needs no second lookup).
- Created inside the same store write as the change that causes them:
  - Admin status change (PATCH /admin/reports/:code) → one notification for the report's
    author and for every supporter whose id belongs to a real user (seed placeholders
    `seed-N` are skipped). `status`/`note` = the new history entry.
  - Reopen by residents (see "Still broken") → the same people **plus every admin**.
  - Nobody is notified about their own action.
- Keep at most 50 notifications per user (drop the oldest).
| Method | Path | Auth | Result |
|---|---|---|---|
| GET | /notifications | signed in (resident or admin) | 200 `{ notifications, unread }`: own only, newest first, max 20; `unread` counts all own unread |
| POST | /notifications/read | signed in | 200 `{ unread: 0 }`: marks all own as read |
Public notification shape: `{ id, code, title, status, note, at, read }` (no `userId`).

### "Still broken" (server)
- Report gains `stillBrokenIds: string[]` (user ids, starts empty; missing in old data = empty).
- Public shape adds `stillBroken` (count) and, when signed in, `stillBrokenByMe`.
| Method | Path | Auth | Body / result |
|---|---|---|---|
| POST | /reports/:code/still-broken | resident | 200 `{ report }`; idempotent per user |
- 400 `"Only fixed reports can be marked as still broken"` when status is not `fixed`.
  Admins 403 ("Staff accounts cannot report or support"). 404 unknown code.
- The report is **reopened** when its author marks it, or when 2 different residents have.
  Reopen = status `open`, remove `fixedAt`, append history
  `{ status: "open", at, note: "Reopened — residents say it is still broken" }`,
  notify (see above). `stillBrokenIds` is cleared on every status change (admin or reopen).
- Seed: Amra (amra@example.com) is the author of 3 reports, one of them `fixed`, and
  has 2 unread notifications about them, so the demo works right after `npm run seed`.

### Notification bell (client)
- In NavBar for any signed-in user: a bell button with an unread badge
  (aria-label "Notifications, 2 unread"). Opens a panel (keyboard reachable, Esc closes,
  focus returns to the bell) listing title, status chip, note, relative time; each item
  links to `/track/<code>`. Opening the panel calls POST /notifications/read.
- Refresh: on sign-in, on every route change, and every 60 s while the tab is visible.
  Empty state: "No notifications yet".

### "Still broken" (client)
- Track page, only when the report is `fixed` and the visitor is a signed-in resident:
  a "Still broken?" box with a button "It's still broken" and the count
  ("2 residents say it is still broken"). After pressing: pressed state, text
  "Thanks — we told the city". If the response shows status `open`, the page shows the
  reopened status and the new history entry. Signed-out visitors see a sign-in link.

### Bosnian language (client)
- Languages: English (`en`) and Bosnian (`bs`, Latin script). Switch in the NavBar
  ("EN | BS" toggle buttons with aria-pressed, labels "English" / "Bosanski").
  Choice saved in localStorage; first visit uses `bs` when navigator.language starts
  with bs, hr or sr, else `en`. `<html lang>` follows the choice.
- Simplest possible mechanism, no library: `client/src/i18n/` with `bs.js` (an object
  whose keys are the **English sentences** and values the Bosnian ones), a
  `LanguageProvider` + `useT()` hook returning `t(text, values)`. `t` returns the
  Bosnian text when the language is `bs` and the key exists, otherwise the English
  key itself; `{name}` placeholders are filled from `values`.
- Everything the app writes is translated: nav, pages, forms, validation messages,
  buttons, aria-labels, category and status names, relative time, empty states,
  map messages. **Server error messages and the server's fixed history notes**
  ("Report received", "Reopened — residents say it is still broken", the admin
  default notes) are passed through `t()` too, so they translate as long as the
  dictionary has the exact English text. User-written content (titles,
  descriptions, admin notes) and neighborhood names are never translated.
- Dates via `Intl` with the chosen locale (`bs-BA` / `en-GB`).

## Phase 6 — Privacy of photos (strip metadata)
Phone photos often carry EXIF: GPS position, time, phone model, sometimes the owner's
name. Reports are public, so CityFix removes this metadata before a photo is stored.
- New module `server/src/stripMetadata.js`, plain Node (Buffer), **no new dependency**:
  - JPEG: walk the marker segments up to Start-of-Scan; drop APP1 (EXIF/XMP), APP2–APP15
    except APP2 ICC colour profile is also dropped (keep it simple: keep only APP0/JFIF
    plus all non-APP segments), drop COM (comment). Copy the scan data unchanged.
  - PNG: walk the chunks; drop `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`; keep the others.
  - WebP: walk the RIFF chunks; drop `EXIF` and `XMP `; fix the RIFF size; if a `VP8X`
    header exists, clear its EXIF (0x08) and XMP (0x04) flag bits.
  - A malformed file is rejected with the existing 400 photo message (never stored).
- `uploads.js` calls it after the magic-byte check and writes the cleaned bytes.
  The orientation tag lives in EXIF; browsers then show the raw orientation. Accepted
  trade-off for privacy (documented in README "Known limitations").
- Tests: a JPEG, PNG and WebP built in the test file with fake GPS/EXIF/text chunks;
  after upload the served file contains none of the marker strings ("Exif", "GPS",
  the fake owner name) and still starts with the right magic bytes and is decodable
  structure-wise (JPEG ends with FFD9, PNG chunks walk to IEND, RIFF size matches).

## Phase 7 — Robustness fixes from the code review + dependency upgrade
Dependencies (done by Claude): react-router-dom 7, Vite 8, @vitejs/plugin-react 6 → `npm audit` 0.

### 1. Hourly report limit survives restarts (server)
- Remove the in-memory creations Map. Count the resident's own stored reports with
  `createdAt` in the last hour. The count and the insert happen inside the **same**
  queued store write, so two parallel requests cannot both pass at 9/10.
  Same 429 message as before.

### 2. A retried submit never creates a duplicate (server + client)
- `POST /reports` accepts an optional `requestId` (JSON field or multipart field):
  8–64 chars of `A–Z a–z 0–9 -`, otherwise 400 `"Invalid request"`.
- Stored on the report as `requestId` (never in the public shape). Inside the queued
  write: if this author already has a report with the same `requestId`, return
  **200** `{ report, duplicate: true }` with that report and do not create a new one
  (no quota use, a newly uploaded photo is deleted). Otherwise 201 as before.
- Client: the report form creates one id with `crypto.randomUUID()` when the form
  opens and keeps it for every retry of that form; a successful submit + "Report another"
  makes a new one.

### 3. Expired session → signed out in the client
- `api.js`: when any request except `/auth/login` and `/auth/me` gets **401**, it fires
  `window.dispatchEvent(new Event('cityfix:session-ended'))` and still throws.
- `AuthContext` listens: sets the user to null and remembers `sessionEnded = true`.
  Protected pages then redirect to `/signin?next=…` (existing RequireAuth) and the
  sign-in page shows "Your session has ended. Please sign in again." (role="status").

### 4. Other tabs follow sign-in / sign-out (client)
- `AuthContext` uses `BroadcastChannel('cityfix-auth')`: after sign-in or sign-out it
  posts `'changed'`; other tabs then call `getMe()` and update.
- When a tab becomes visible again (`visibilitychange`), it also calls `getMe()`
  (covers a server restart or a sign-out made elsewhere). No polling.
- Browsers without BroadcastChannel just skip that part.

### Docs
README "Known limitations" loses these four items; STUDY_GUIDE gets Q&A 99–103.

## Phase 8 — Compact mobile header + display settings
### Mobile header (below Tailwind `sm`, 640 px)
Measured problem: at 390 px the header used four rows (~180 px) and pushed the map half
way down the screen.
- Row 1: logo · EN|BS · display settings button · bell (signed in) · account button
  (person icon, aria-label "My account (Amra Kovačević)", links to `/account`; admins:
  links to `/admin`) — signed out: "Sign in" link instead of bell + account.
- Row 2: the main nav (Map, Report, Track, City status), unchanged.
- The big "Report a problem" button is hidden below `sm` (nav "Report" goes to the same page).
- "Sign out" is hidden from the mobile header and shown on `/account` (and `/admin`)
  as a normal button at the top. Desktop (≥ sm) header stays exactly as it is now.
- Header must stay ≤ 2 rows at 390 px in **both** languages.

### Display settings (WCAG 1.4.4 resize text, 1.4.6 contrast enhanced)
- An "Aa" button (aria-label "Display settings", aria-expanded) opens a small panel
  (same behaviour as the bell: Esc closes, focus returns) with two groups of toggle buttons:
  - **Text size**: Normal / Large / Extra large → sets the root font size to 100 % /
    112.5 % / 125 % (`html` class `text-scale-1|2|3`). Tailwind uses rem, so the
    whole interface grows. Layout must not break at Extra large (no horizontal page scroll at 390 px).
  - **Contrast**: Standard / High → `html.high-contrast`: muted text becomes near-white
    (#E6EDF7), glass panels become solid #0B1220 with a 2 px light border, borders
    `edge` become #94A3B8, focus ring 3 px, the map tile labels are not touched.
    Implement by turning the Tailwind colors `muted`, `edge`, `panel` into CSS
    variables (`rgb(var(--muted) / <alpha-value>)` pattern) defined in `:root` and
    overridden in `html.high-contrast`. Keep every current color identical in Standard.
- Both choices are saved in localStorage (`cityfix-display`) and applied before the first
  paint (small inline script in index.html) so the page does not flash.
- If the OS asks for more contrast (`prefers-contrast: more`) and the user never chose,
  start in High.
- All new texts translated in bs.js.

## Phase 11 — Stop meaningless text and unreviewed photos

### Meaningful text (server is the rule, client mirrors it for instant messages)
- One function `meaningfulTextError(text, { minWords })` in `server/src/validation.js`,
  copied (same logic, short comment "keep in sync with the server") into the client next
  to `invalidLength` in `ReportDetails.jsx`. Runs after the length checks.
  A text is rejected when **any** of these is true:
  1. fewer than `minWords` words of at least 2 letters (letters = Unicode `\p{L}`, so č, ć, š, ž, đ count);
  2. letters are less than half of the non-space characters (`1231231231`, `!!!???`);
  3. one character repeated 6 or more times in a row (`aaaaaa`, `......`).
- Title: `minWords: 1` → error "Use words in the title, not only numbers or symbols".
- Description: `minWords: 3` → error "Describe the problem in words (at least 3 words)".
- Both errors in bs.js. Seed data and existing tests already pass these rules.
- Tests: `1231231231`, `asd`, `aaaaaaaaaaaa`, `12345 abc 678 999` rejected; `Rupa na cesti kod škole` and
  the seed texts accepted (title and description, both languages).

### Photos need admin approval before the public sees them
- A resident's photo is saved with `photoStatus: 'pending'`. Admin "after" photos need no review.
  Reports without `photoStatus` (older data) count as approved.
- `publicReport(report, user)`:
  - `photo` is the URL only if approved, **or** the viewer is the author, **or** the viewer is an admin; otherwise `null`.
  - adds `photoStatus` (`'pending'` | `'approved'` | `null` when no photo) only for the author and admins.
  - So the "Has photo" icon in lists and the photo on the tracking page appear for the public only after approval.
- New route `PATCH /api/admin/reports/:code/photo` with `{ "action": "approve" | "remove" }` (admin only, queued write via `withReport`):
  - approve → `photoStatus: 'approved'`.
  - remove → delete the file from uploads (after the DB write succeeds), `photo: null`, `photoStatus` removed,
    and the author gets a notification "Your photo was removed because it did not show the problem."
    (notification `{ code, title, note, at, read:false }` — reuse the bell; `status` = the report's current status).
  - 404 unknown code, 400 bad action, 400 "This report has no photo waiting for review" when not pending.
- `GET /api/admin/summary` adds `photosToReview` (count of pending photos).
- Uploaded files keep random UUID names, so a pending photo URL cannot be guessed.

### Client
- Admin dashboard: a new section **"Photos to review (n)"** above the queue (hidden when 0):
  each item shows the photo (max 12 rem high, `alt` = report title), title, code (link to `/track/:code`),
  neighborhood, and two buttons **Approve** and **Remove**. Remove asks inside the item
  ("Remove this photo? The resident will be told." with Confirm / Cancel — no browser dialog).
  After either action: the item disappears, a polite status message "Photo approved" / "Photo removed",
  focus moves to the next item's Approve button or to the section heading. Summary count updates.
- Tracking page, author view with `photoStatus: 'pending'`: under the photo a note
  "Waiting for review — only you and the city staff can see this photo."
- Report success screen when a photo was sent: one line "Your photo will be public after a staff member checks it."
- Report form, next to the photo input help text: "Photos are checked by staff before they are public."
- All new texts translated in bs.js. STUDY_GUIDE: add Q&A about both rules (why server-side, why moderation
  instead of automatic image recognition: no reliable rule can judge a photo; AI services cost money,
  send photos to a third party and were not part of the course).

## Phase 12 — Sample data in both languages

Goal: in Bosnian mode the demo shows no English. Only the **sample data** (seed) is bilingual;
text that people type later (new reports, admin notes) stays in the language it was written in.
- `server/data/seed.json`: every seed report gets `"translations": { "bs": { "title": "…", "description": "…" } }`;
  every seed history entry with a human note (not the system notes that client/src/i18n/history.js
  already translates, e.g. "Report received") gets `"translations": { "bs": { "note": "…" } }`;
  every seed notification gets `"translations": { "bs": { "title": "…", "note": "…" } }`.
  Natural Bosnian (ijekavian), same meaning, same place names; match the tone of client/src/i18n/bs.js.
- Language of a request: `client/src/api.js` `request()` sends the header `Accept-Language: bs` or `en`
  (the current UI language from localStorage key used by LanguageProvider). A small middleware in
  `app.js` sets `req.language = req.acceptsLanguages('bs', 'en') === 'bs' ? 'bs' : 'en'`.
- `publicReport(report, user, language)`: when `language` has a translation, use it for `title`,
  `description` and each history `note`; otherwise the original. Never send the `translations` object itself.
  Every call site passes `req.language`. Same for `publicNotification(notification, language)`.
- New notifications created by `notifyStatusChange` (and the photo-removal notification) copy
  `report.translations?.bs?.title` into their own `translations.bs.title` so a seed report's title is
  still translated in the bell. The admin's note is not translated.
- Client: when the language changes, pages must load their data again → in `App.jsx` give `<Routes>`
  (or the main element's content) `key={language}`. The map already remounts on language change.
- Tests: `GET /api/reports/:code` with `Accept-Language: bs` returns the Bosnian title, description and
  seed note; with `en` or no header the English; `translations` never appears in any response;
  a status change on a seed report creates a notification whose title is Bosnian for `bs`.
- STUDY_GUIDE: one Q&A "Why is the sample data in two languages but new reports are not?"
  (real users write in their own language; automatic translation would need an external service;
  the sample data is bilingual so the demo works in both languages).

## Phase 13 — UI for the demo: progress steps, before/after slider, impact card, heatmap, list filters

No new dependencies. Every new text in bs.js. Keyboard and screen reader friendly (same standard as
docs/ACCESSIBILITY.md), respects `prefers-reduced-motion`, works at 390 px and in high contrast / large text.

### 1. Progress steps on the tracking page (`ReportHistory.jsx` + new `ReportProgress.jsx`)
- Above the history: three steps like a parcel tracker — **Received → In progress → Fixed** — as an
  `<ol>` with connecting lines. Done steps: filled circle with a check, colored by `statuses.js`;
  current step: `aria-current="step"`, ring; future steps: muted outline.
- Under each reached step: its date (numeric, current locale) — the latest history entry that reached it.
- A report reopened after "fixed" (status `open` and an earlier `fixed` entry) shows a small coral line
  under the steps: "Reopened on {date}" so the timeline does not lie.
- Report skipped "in progress" (open → fixed): that step shows as done without a date.
- The full history list stays below with a heading "All updates" (unchanged content).

### 2. Before/after slider (`ReportPhotos.jsx`)
- When the report has both a visible `photo` and an `afterPhoto`: one comparison box (aspect 4/3,
  `object-cover`) — the after image on top, clipped with `clip-path: inset(0 0 0 {p}%)`; a vertical
  handle line at p %; labels "Before" (left top) and "After" (right top).
- Control is a real `<input type="range" min=0 max=100>` laid over the box (full size, transparent,
  `aria-label` "Compare before and after photos", `aria-valuetext` "{n} % after"), so mouse drag,
  touch and arrow keys all work. Start at 50. Visible focus ring on the handle.
- Below the box: links "Open before photo" / "Open after photo" (full size in a new tab).
- Only one photo → today's layout. High contrast: labels on solid background.

### 3. Impact card on My reports (`AccountPage.jsx`, new `ImpactCard.jsx`)
- At the top of the account page (only when the resident has ≥ 1 report): heading "Your impact" and
  four numbers in a row (2×2 on mobile): **Reports sent**, **Fixed**, **Neighbours who agreed**
  (sum of `supporters` on own reports), **Average days to fix** (own fixed reports: first `fixed`
  history entry − `createdAt`, rounded; "—" if none).
- One sentence under it: "When the city answers, people report again — thank you for helping {city}."
  with city "Sarajevo". Computed in the client from `/api/reports/mine` — no server change.

### 4. Heatmap on the home map (`CityMap.jsx`, `map/clusters.js`)
- A small segmented control in the top-right corner of the home map: **Pins | Heatmap**
  (two buttons, `aria-pressed`, translated). Default Pins.
- Heatmap: a second, **non-clustered** GeoJSON source with the same filtered reports and a MapLibre
  `heatmap` layer; weight = 1 + supporters/10 (max 5); colors from transparent → cyan → lime → coral
  (night palette); radius grows with zoom. While heatmap is on, clusters and pin markers are hidden;
  a short legend under the control: "Fewer → More reports".
- Uses the same filtered list as the pins (category, status, search below).

### 5. Filter, sort and search the home list (`HomePage.jsx`)
- Above "Recent reports": a search box (label "Search reports", placeholder "Street, neighbourhood or problem"),
  status chips **All / Open / In progress / Fixed** with counts (counts respect category + search),
  and a sort select **Newest first / Most supported**.
- Search matches title, description and neighborhood, case- and accent-insensitive
  (`normalize('NFD')` and remove marks, so "cevabdzinica" finds "ćevabdžinica").
- The same filtered list feeds the map and the list. A polite live region says "{n} reports shown".
- No result: "No reports match. Clear filters" button that resets search, status and category.
- Filters live in component state (reset on reload). Category chips keep working as today.

### Demo photos
- Two seed photos for the fixed report CF-3CYQ9B (loose handrail): `server/data/seed-photos/handrail-before.jpg`
  and `handrail-after.jpg` (same camera angle; ≤ 300 KB each, no EXIF). `seedDatabase` copies them into the
  uploads folder and the seed report points `photo` (approved) / `afterPhoto` at them. `demo:reset` restores them.
- STUDY_GUIDE: Q&A for the progress steps (how the current step is computed), the slider (why a range input),
  the heatmap (why a second non-clustered source) and the search normalisation.

## Phase 14 — Abuse protection (2026-12-12)

- **Login lockout per network and email.** Failures are counted per `${req.ip}|${email}`:
  5 failures → 429 for the rest of 15 minutes, across both portals; success clears that pair.
  A second counter per address: 20 failures for any emails → 429 for 15 minutes.
  Reason: counting by email alone let anyone lock a resident out.
- **New accounts.** One address may create 3 accounts per hour (only successful ones count) → 429
  "Too many new accounts from this network. Please try again later".
  Accounts younger than 24 h get 403 "New accounts can do this 24 hours after signing up" when
  adding support or marking someone else's fixed report as still broken. Removing support and
  the author's own reopen are always allowed. `publicUser` now includes `createdAt`.
- **Who changed it.** Each new history entry stores `by: { id, name, role }`. `publicReport`
  sends `by: { name, role }` only to admins; notifications never include it.
  The tracking page shows "by {name} (staff)" / "(resident)" next to the time for admins.
- **Staff password.** `CITYFIX_ADMIN_PASSWORD` in `server/.env` replaces the public demo staff
  password when seeding. README says the listed passwords are demo-only.
- Counters live in `server/src/limiter.js` (`createLimiter({ max, windowMs })`), in memory.

## Phase 15 — Report wizard, skeletons and toasts, light theme, React tests (2026-12-12)

### 15a Step-by-step report form (`/report`)
- Same single `<form>` and the same state in `ReportForm`, split into 4 steps:
  1 Location · 2 Category · 3 Description · 4 Photo and review.
- Top: progress bar + ordered list of the 4 step names; the current one has `aria-current="step"`,
  done steps show a check. Text "Step {n} of 4" for screen readers and sighted users.
- Buttons: **Back** (not on step 1) and **Next**; on step 4 **Submit report**.
  The form's onSubmit runs `next()` on steps 1–3 (so Enter in the title goes forward) and `submit()` on step 4.
- Next validates only the current step with the existing rules and messages and focuses the first
  problem (pin → `#neighborhood`, category → first `.category-chip`, text fields, photo).
- On every step change focus moves to the step heading (`tabIndex={-1}`), and the page scrolls to top
  (instant when `prefers-reduced-motion`).
- Values survive Back/Next (state stays in `ReportForm`). The map is only mounted on step 1; the pin stays.
- NearbyReports shows on step 2 once a category is chosen (needs pin + category, as now).
- Step 4: PhotoInput + a summary card (location/neighbourhood, category, title, description, photo name)
  with an **Edit** button per row that jumps to that step. Server errors appear on step 4.
- Layout works at 320 px; no horizontal scroll. The existing `requestId` retry rule is unchanged.

### 15b Skeleton loading and toasts
- `components/Skeleton.jsx`: grey blocks in the shape of the content (`aria-hidden="true"`), pulsing;
  no animation under `prefers-reduced-motion`. The existing loading sentence stays as `sr-only`
  inside `role="status"` so screen readers still hear it.
  Used for: home report list (3 cards), My reports (account), City status (tiles + rows),
  admin summary, admin queue, photo review, tracking page, notification panel.
- `components/Toast.jsx`: `ToastProvider` (wraps App in main.jsx) + `useToast()` → `showToast(text)`.
  One always-present live region (`role="status"`, `aria-live="polite"`), fixed bottom-right
  (bottom-centre under 640 px), max 3 toasts, each hides after 4 s, has a close button (×, labelled
  "Close message"), does not steal focus, no slide animation under reduced motion.
- Toasts for: support added / removed (Me too), status update saved (admin), photo approved / removed
  (admin), signed out. Do not duplicate an inline message that already says the same thing.
- Callers pass already-translated text (`t(...)`); every new English text is in bs.js.

### 15c Light theme
- Aa panel gets a third group **Theme: Dark | Light** (saved in `cityfix-display` as `theme`,
  default `dark`; index.html applies the `light` class before React loads, like contrast and size).
- Colours become CSS variables (`rgb` triplets) used by Tailwind: `night` (page background),
  `light` (main text), `panel`, `muted`, `edge`, the accents `coral cyan lime violet`, and a new
  `on-accent` for text on accent fills (dark theme #0B1220, light theme white).
  Light theme values: background #F5F7FB, text #0F172A, panel white, muted #475569,
  coral #C42B31, cyan #0E7490, lime #4D7C0F, violet #6D28D9 (all ≥ 4.5:1 on white).
- Replace hard-coded dark-only classes (`white/…` overlays, `text-red-300`, `slate-…`, `text-night` on
  accent fills) with the variable colours so both themes work. High contrast works in both themes.
- The map follows the theme (changed 2026-12-13 at the user's request): light theme uses OpenFreeMap
  Positron with light-grey 3D buildings, dark theme the night style. Pins keep their neon colours with a
  dark centre in both. Map popups and controls follow the theme.
- Acceptance: Lighthouse accessibility 100 and axe 0 violations in light theme (EN, normal and high
  contrast) on home, track, status, report, account, admin.

### 15d React tests
- `vitest` (environment `jsdom`) + `@testing-library/react`; `client/src/**/*.test.jsx` next to the code,
  setup file `client/src/test/setup.js`. `npm test` in client runs `vitest run`; the root `npm test`
  runs server and client tests; CI runs both.
- Test behaviour the user sees, through roles and labels (no class names, no snapshots):
  the wizard (Next blocked with an error and focus on the problem, Back keeps values, Enter in title
  goes forward, Edit jumps back, submit sends one request), meaningful-text rule, Me too
  (signed out → link, own report → no button, optimistic count and rollback on error, toast),
  toasts (appear, close, auto-hide with fake timers), language `t()` with placeholders and the BS switch,
  ReportProgress steps, Display settings (theme/contrast/size classes and storage), home search
  (accent-insensitive, place match).
- API calls are mocked with `vi.mock('../api')`; the map is never rendered in tests (mock MapSlot/LocationPicker).

## Course-stack migration (decided 2026-12-12, presentation 27 Dec 2026)
The course (CS412, slides in ~/Desktop/website) teaches React + **TypeScript** + Vite, React Router,
Express + **Prisma + PostgreSQL**, and **global CSS + CSS Modules**. Using things the course did not show
is a disadvantage, so CityFix moves to that stack in three phases on branch `v9-course-stack`
(16 server, 17 client TypeScript + simplifications, 18 CSS Modules), then one docs refresh.
The HTTP API (paths, status codes, JSON shapes, error texts) does not change in any phase, so the
client and its tests keep working between phases.

## Phase 16 — Server in TypeScript with Prisma + PostgreSQL
> The database part of this phase (Prisma, PostgreSQL, migrations, `prisma.$transaction`, the write queue) was
> replaced in phase 19 by SQLite with better-sqlite3. The TypeScript part still applies.
- **Versions:** prisma / @prisma/client / @prisma/adapter-pg 7.10.1, typescript 7.0.2, tsx (runs .ts),
  @types/* for node 22, express 4, multer, cookie-parser, supertest. Already installed in server/.
- **TypeScript:** every file in server/src, server/scripts and server/test becomes `.ts`. `strict: true`,
  `noUnusedLocals`, `noUnusedParameters`, module `nodenext`, `noEmit`. Use `type` aliases, not
  `interface` (course style); no `any`. Shared shapes in `server/src/types.ts`.
  Scripts: `dev` = `tsx watch src/index.ts`, `start` = `tsx src/index.ts`,
  `typecheck` = `tsc --noEmit`, `test` = `node --import tsx --test --test-concurrency=1 "test/*.test.ts"`,
  `seed` / `demo:reset` via tsx, `postinstall` = `prisma generate`.
  `lint` in server becomes `tsc --noEmit` (ESLint is removed from server: the compiler checks unused code).
- **Prisma:** `server/prisma/schema.prisma`, `server/prisma.config.ts` (datasource url from `DATABASE_URL`),
  generator `prisma-client` with output `../src/generated/prisma` (git-ignored, made by `prisma generate`).
  One client in `server/src/db.ts`: `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })`.
  Migrations in `server/prisma/migrations/` (committed), created with `prisma migrate dev --name init`.
- **Schema** (names as below):
  - `User` id String @id, name, email @unique, role `Role` enum (resident, admin), passwordHash String,
    salt String, createdAt DateTime. Relations: reports, supports, stillBrokenVotes, notifications.
  - `Report` id String @id, code @unique, title, description, titleBs String?, descriptionBs String?,
    category `Category` enum (roads, garbage, streetlights, accessibility), status `Status` enum
    (open, in_progress, fixed), neighborhood, lat Float, lng Float, photo String?, photoStatus String?
    ("pending" | "approved"), afterPhoto String?, createdAt, fixedAt DateTime?, requestId String?,
    authorId String? → User (optional: seed reports from the public have no author).
    @@unique([authorId, requestId]).
  - `StatusChange` id Int autoincrement, reportId → Report (onDelete Cascade), status, at, note,
    noteBs String?, byId String?, byName String?, byRole Role? (was `history[]` + `by`).
  - `Support` userId → User, reportId → Report, @@id([userId, reportId]) (was `supporterIds`).
  - `StillBrokenVote` same shape (was `stillBrokenIds`).
  - `Notification` id String @id, userId → User, code, title, titleBs String?, status, note, noteBs String?,
    at DateTime, read Boolean @default(false).
  Translations become plain columns (`titleBs`, `noteBs`…) instead of a JSON object.
- **Seed supporters:** the 51 placeholder supporter ids in seed.json become real `User` rows
  ("Sarajevo resident 1…51", email `seed-N@cityfix.invalid`, role resident, passwordHash `"!"`, salt `""`
  so nobody can sign in with them; `verifyPassword` must return false for them). They count as residents.
- **Data access:** `src/store.js` becomes `src/store.ts` with the same functions, now async Prisma calls
  (`findMany`/`findUnique` with `where`, `include`, `orderBy`, `_count`). Routes ask Prisma for what they
  need instead of loading everything. Multi-step writes (quota + idempotent create, status change +
  history + notifications, votes that may reopen, photo review) run in `prisma.$transaction` inside the
  existing in-process `enqueue` queue (one server; the queue keeps check-then-write steps from interleaving).
  Unique constraints back it up: duplicate email → 409, duplicate support → no-op.
  The 50-notifications-per-user cap stays (delete older rows in the same transaction).
- **Conversion to the API shape** stays in `publicReport.ts` / `publicNotification`: Date → ISO string,
  `titleBs` etc. picked for `req.language === 'bs'`, `history` from StatusChange ordered by `at`, `id`.
- **Sessions and limiters** stay in memory (unchanged behaviour).
- **Config:** `DATABASE_URL` in `server/.env` (git-ignored); `.env.example` gets
  `DATABASE_URL=postgresql://USER@localhost:5432/cityfix`. Tests use `TEST_DATABASE_URL`
  (default `postgresql://localhost:5432/cityfix_test`); the test helper migrates nothing — CI and the
  developer run `prisma migrate deploy` first (`npm run db:test` script does it for the test URL).
- **Tests:** all 110 behaviours keep a test. Helpers: `resetDatabase()` (deleteMany in FK order, then
  createMany from the parsed seed with precomputed hashes — no scrypt per test), `snapshot()` returning
  `{ users, reports, notifications }` in the old JSON shape so existing assertions keep their meaning.
  Run files one at a time (`--test-concurrency=1`) because they share one test database.
- **CI:** GitHub Actions job gets a `postgres:17` service; steps: install, `prisma migrate deploy`
  against it, typecheck, server tests, client lint + tests, build.
- **Demo:** `npm run demo:reset` empties the tables and seeds again (still refuses while the API listens);
  uploads handling unchanged. README "Run it" gains: start PostgreSQL, `createdb cityfix`,
  set DATABASE_URL, `npx prisma migrate deploy`, `npm run seed`.

## Phase 17 — Client in TypeScript, course-style React
- **Match `npm create vite@latest -- --template react-ts`** (create-vite 9.4, checked 2026-12-12): React 19,
  TypeScript ~7.0.2, `tsconfig.json` + `tsconfig.app.json` + `tsconfig.node.json` exactly like the template
  (+ `"types": ["vite/client", "vitest/globals"]` only if tests need it), `vite.config.ts`,
  lint = **oxlint** with the template's `.oxlintrc.json`, build = `tsc -b && vite build`.
  ESLint is removed from the client. Router package is `react-router` (as in the slides), not `react-router-dom`.
- Every `.js/.jsx` in client/src becomes `.ts/.tsx` (tests `.test.tsx`). Shared API shapes in
  `client/src/types.ts` (`type` aliases: PublicReport, HistoryEntry, PublicUser, Notification, CityStatus…),
  mirroring server/src/types.ts. No `any`. Component props get a `type …Props`.
- **Use only what the course showed, unless it is needed:**
  - Remove `useCallback` and `useMemo` (plain functions / plain computation in render).
  - Remove `lazy` + `Suspense` and the class error boundary (`MapSlot`): import maps normally; BaseMap
    catches a failed map start (try/catch around `new maplibregl.Map`, plus the map `error` event) and
    shows the same "Map unavailable — use the list." fallback.
  - Remove the cross-tab sync (`BroadcastChannel`, `visibilitychange`). A request that gets 401 still
    signs the tab out (existing behaviour).
  - Keep `useRef` only for focus management and the map instance/markers (explain in a comment).
  - Keep `useLocation` / `useSearchParams` / `<Navigate>` only for the sign-in redirect (`?next=`).
- Behaviour, text, accessibility and the HTTP calls stay the same. All 39 client tests keep their intent
  (rename to .test.tsx, adapt to removed features: e.g. no MapSlot mock needed).
- Acceptance: `npx tsc -b`, `npx oxlint`, `npx vitest run`, `npx vite build` all pass.

## Phase 18 — Global CSS + CSS Modules (no Tailwind)
The course (lecture 6, "Basic styling") shows two tools, and CityFix uses exactly those:
- **Global CSS** — `src/index.css`, imported once in `main.tsx`: the colour variables (dark, light and
  high-contrast themes, `html.light`, text scale), element defaults (body, headings, links, focus ring,
  `prefers-reduced-motion`), and the few classes shared by many components (`.form-input`, buttons,
  `.visually-hidden`, MapLibre overrides, `.city-pin`, the toast animation). Keep this file short and grouped
  with comments.
- **CSS Modules** — every component that needs its own styles gets `Name.module.css` next to it, imported as
  `import styles from './Name.module.css'` and used as `className={styles.card}`. Class names describe the
  thing (`card`, `header`, `statusChip`), not the look. Combine with a template string
  (`` `${styles.chip} ${styles.active}` ``) — no classnames library.
- Tailwind, PostCSS and autoprefixer are removed (packages and config files). No other CSS tooling.
- **The app must look the same** (colours, spacing, breakpoints at 640/1024 px as `@media`, dark/light,
  high contrast, text scale 100/112.5/125 %, 320 px with no horizontal scroll). Accessibility unchanged:
  visible focus, 24 px minimum targets, contrast.
- Status/category colours that came from Tailwind class strings in `statuses.ts` / `categories.ts`
  become plain data (a colour variable name or a key the module maps to a class).
- Acceptance: `tsc -b`, `oxlint`, `vitest run`, `vite build` pass; no `tailwind` anywhere in client/.
  Claude compares screenshots against the phase 17 build side by side.

## Phase 19 — Database as taught in "Backend Development Fundamentals" (decided 2026-12-17)
The database lecture teaches SQLite with **better-sqlite3**: `new Database("file.db")`,
`db.exec` with `CREATE TABLE IF NOT EXISTS`, `db.prepare(sql)` with `.run()` / `.get()` / `.all()`, and `?`
placeholders ("never build SQL by joining strings"), with the SQL in a separate `database` file.
The user asked to use only what the lecture shows, so Prisma and PostgreSQL are removed. Branch `v10-sqlite`.
- **Packages:** `better-sqlite3` (+ `@types/better-sqlite3`). Removed: `prisma`, `@prisma/client`,
  `@prisma/adapter-pg`, the `prisma/` folder, `prisma.config.ts`, `src/db.ts`, `src/databaseUrl.ts`,
  generated client, `db:test` and `postinstall` scripts, the PostgreSQL service in CI.
- **`server/src/database.ts`:** opens `server/data/cityfix.db` (tests: `server/data/cityfix-test.db`, chosen
  when `NODE_ENV=test` or under the Node test runner) and runs one `db.exec` with
  `CREATE TABLE IF NOT EXISTS` for `users`, `reports`, `statusChanges`, `supports`, `stillBrokenVotes`,
  `notifications`. Column names equal the TypeScript field names, so a `SELECT *` row is the object.
  Only lecture column rules: `TEXT` / `REAL` / `INTEGER`, `PRIMARY KEY`, `AUTOINCREMENT`, `NOT NULL`.
  Dates are ISO text (they sort correctly as text). `read` is `INTEGER` 0/1. `.db` files are git-ignored.
- **Types:** one `type` per table in `server/src/types.ts` (`User`, `Report`, `StatusChange`,
  `Notification`) plus `Role`, `Category`, `Status`. `ReportDetails` = a report row + `history`,
  `supporters`, `stillBroken`, `supportedByMe`, `stillBrokenByMe`.
- **Queries:** every database access is a prepared SQL statement with `?` values (no string-built SQL).
  `store.ts` holds the insert helpers and the multi-step changes; routes run simple `SELECT`s themselves.
  Sorting that needs counts (admin queue, top five on City status) is done with `Array.sort` in JavaScript.
- **No write queue, no transactions:** better-sqlite3 is synchronous, so a check and the write after it run
  without another request in between. Uniqueness (one account per email, one support per person and report)
  is checked in code before inserting; support deletes the old row first, so repeating it is harmless.
  Trade-off (listed in README limitations): a change of several rows is several statements; if the server
  stopped halfway, part of it could stay saved. The two tests that forced a database error halfway to check
  rollback are removed (108 server tests).
- **Unchanged:** HTTP API (paths, codes, JSON, error texts), seed.json, sessions and limiters in memory,
  uploads, client. `npm run seed` / `demo:reset` empty the tables with `DELETE FROM` and insert the seed.
- **Setup:** `npm run install:all`, `npm run seed`, `npm run dev`. No database server, no `.env` needed
  (`.env` stays optional for `PORT` and `CITYFIX_ADMIN_PASSWORD`).
- **Docs:** README, CODE_TOUR, STUDY_GUIDE and ACCESSIBILITY lose Prisma/PostgreSQL text; answers explain the
  same ideas with SQL and better-sqlite3. No new topics beyond the lecture.

## Phase 20 — Your reports on the Report page, plain before/after photos (decided 2026-12-18)
Asked by the user after testing the live site.
- **Your reports:** on `/report`, a signed-in resident sees a "Your reports" box under the page title and above
  the form (`client/src/components/YourReports.tsx`): the newest three of `GET /api/reports/mine`, each a link
  to `/track/:code` with its status chip, and "See all (n)" to `/account`. Hidden when the resident has none.
  The page title moves out of the form so the headings stay in order (h1, then h2 Your reports).
- **After submitting:** "Report received" says the report is under Your reports. The main button is
  "View your report" (`/track/:code`). The tracking code stays, smaller, as "Tracking code to share" with
  Copy, because people without an account follow a report by its code.
- **Photos:** the before/after slider (range input + clip-path) from phase 13 is removed. The resident's photo
  is labelled Before; the staff photo added when marking fixed is labelled After; side by side from 640 px,
  stacked below. A single photo has no label. No location check on the after photo (the user decided against
  it); the safeguard is the resident's Still broken button.
- No server change. Client tests: the success test uses "View your report"; a new test checks the Your reports list.


## Phase 21 — Block offensive words (decided 2026-12-18)
Asked by the user after friends wrote insults into reports on the live demo.
- One file `profanity.ts` with `hasOffensiveWords(text)`, kept identical in `server/src/` and `client/src/`
  (a server test compares the two files). The filter uses word lists and regular expressions, including checks for Turkish phrases.
- **Lists** (English, Bosnian and Turkish, lowercase, without accents): `words` are blocked only as whole words
  (`ass`, `dick`, `kurac`, `picka`…); `stems` are blocked at the start of a word so that endings are caught
  (`fuck` → fucking, `jeb` → jebem, jebote; `zajeb`, `odjeb` for prefixed forms). Mild insults that also
  appear in real complaints (`idiot`, `budala`, `smrad` = stench, `piss`) are not blocked.
- **Before matching:** lowercase; `đ` → `dj`; remove accents (č, ć → c, š → s, ž → z); in words that contain a
  letter, read look-alike characters as letters (`0 o, 1 i, 3 e, 4 a, 5 s, 7 t, @ a, $ s`; so `sh1t` = shit,
  but a bus number such as `455` stays a number); every letter may repeat (`fuuuck`).
- **Whole words only**, never a search inside a word: `class`, `assess`, `Dickens`, `hljeb` (bread),
  `žlijeb` (gutter), `picket` and `posramiti` stay allowed.
- **Where:** report title and description (server `reportError` after the meaningful-text checks →
  400 "Please remove offensive words from the report"; client `reportFieldError` shows the same message
  on the field), and the name on registration (server `registrationError` and client `AuthForm` →
  "Choose a name without offensive words"). Staff notes are not checked.
- Existing reports are not changed; demo reset removes them. Any word list can be bypassed (`f u c k`);
  the goal is to stop casual swearing.
- Tests: unit tests for blocked and allowed words, API tests for report and registration, every seed text
  and name passes, the client and server files are identical, client field error.

## Phase 22 — Staff delete reports, report details on the map, "All" shows everything (decided 2026-12-18)
Asked by the user after testing the live demo.
- **Delete (staff only):** `DELETE /api/admin/reports/:code` → 204; 404 for an unknown code; 401/403 for
  everyone else. `deleteReport(code)` in `store.ts` runs plain SQL `DELETE` statements: the report's supports,
  still-broken votes, status history, the notifications about it (by code), then the report row. The route
  then removes its before/after photo files from `uploads/`. Permanent; the author is not notified.
  UI: each row in the admin queue gets "Delete" next to "Update". It opens a confirmation in the row
  ("Delete this report? This cannot be undone." → "Delete" / "Cancel", like the photo removal step).
  After deleting, the queue and the summary reload and a toast says "Report deleted".
- **Report details on the map:** clicking a pin on the home map (or "Show on map" on a card) opens a details
  card over the bottom of the map instead of the small MapLibre popup: photo (the after photo when the report
  is fixed, otherwise the approved photo), title, category, neighbourhood, status, the start of the
  description, Me too (the count also updates the list) and "View details" (`/track/:code`), plus Close.
  The card is plain React (`ReportPreview.tsx`) rendered by `CityMap`; the open report is derived from the
  current list, so a filter that hides it also closes the card. The heatmap view closes it. The track page map
  keeps its popup. (A popup with React buttons would need `createPortal`, which the course does not teach.)
- **"All" status filter:** also clears the category, so it shows every report (search text stays). Its count is
  every report that matches the search; it is pressed only when neither a category nor a status is chosen.

## Phase 23 — Sarajevo weather ticker and icy-road reports (2026-12-20)

- The Navbar displays Sarajevo local time and a continuously moving, single-line weather ticker in English or Bosnian. It refreshes every 10 minutes and shows a translated message if weather data is unavailable. The Home page has no separate weather card.
- Hovering pauses the ticker. Tab into it or touch it to switch to manual scrolling. Moving focus away restores automatic scrolling unless reduced motion is enabled.
- The server requests only current conditions from Open-Meteo for Sarajevo. It caches successful results for 10 minutes and aborts upstream requests after 8 seconds. Upstream failures return HTTP 502.
- The ticker includes temperature, feels-like temperature, precipitation, snowfall, wind, humidity and an estimated icy-road risk. The risk is possible when the current temperature is at or below 1 °C and precipitation or snowfall is reported.
- `Icy roads` is a report category with its own ice-blue category colour, separate from the report status colours.
- Home-page search ignores diacritics and treats Bosnian `đ` as `dj`, so searches such as `cevabdzinice` can find `ćevabdžinice`.
