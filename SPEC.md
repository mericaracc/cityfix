# CityFix — Specification (single source of truth)

CityFix lets citizens of **Sarajevo** report and track urban problems — damaged
roads, garbage, broken streetlights, accessibility issues — on a city map, so
Sarajevo becomes cleaner, safer and more accessible. The app serves Sarajevo only. Course project (social responsibility web app). All UI text and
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
  Map: `leaflet` + `react-leaflet` v4 (React 18 compatible) with OpenStreetMap tiles
  (attribution required). These are the only libraries added beyond the course stack.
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
  "district": "one of DISTRICTS (see Sarajevo section)",
  "address": "string 3..150",
  "location": "{ lat: number, lng: number } | null  (must be inside SARAJEVO_BOUNDS)",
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
| GET | `/api/issues` | `?category=&status=&district=&q=&sort=newest\|oldest\|upvotes` (district = exact DISTRICTS id) | 200 `Issue[]` |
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
3. **Browse `/issues`** — List / Map toggle (synced as `view=list|map` in the URL; list is
   the default and the accessible alternative to the map). Filters (category, status,
   district select, search) synced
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
~18 issues at real Sarajevo places (see Sarajevo section), labelled as demo data.
Histories consistent with status, a few comments; 3 issues have no pin.
No photos needed in seed (photoUrl null) — UI shows a category illustration/icon.

## Out of scope
User accounts, email notifications, browser geolocation ("use my location"), cities other than Sarajevo. (Mention as "future work".)

## Sarajevo + map (v2)
- **Scope:** Sarajevo only. Branding line: "CityFix Sarajevo". Footer + README note:
  "Demo data — the seeded reports are examples, not real reports."
- **DISTRICTS** (shared constant, server validates the id; client shows the label):
  `stari-grad` Stari Grad, `centar` Centar, `novo-sarajevo` Novo Sarajevo,
  `novi-grad` Novi Grad, `ilidza` Ilidža, `vogosca` Vogošća.
- **SARAJEVO_BOUNDS:** lat 43.78..43.92, lng 18.20..18.50 (covers the six districts).
  Map default centre [43.8563, 18.4131], zoom 13; `maxBounds` = these bounds (padded slightly).
- **location** is optional on the API (accessibility: a keyboard / screen-reader user
  must be able to report with district + address only). Multipart sends `lat` and `lng`
  as two text fields; JSON may send `location: {lat,lng}`. Both present or both absent;
  numbers inside bounds; otherwise 400 with `details.location`.
- **Report page:** a map picker under the address field: click/tap the map to drop a pin,
  plus a keyboard-operable button "Place pin at map centre" and "Remove pin". Shows the
  chosen coordinates as text. Map container has an accessible label and a visible hint
  explaining that the pin is optional.
- **Map visible to everyone (v2.1):** the map is no longer hidden behind a toggle.
  - Home page: a large "Reports across Sarajevo" map right below the hero, showing every
    report with a pin (same markers/popups/legend as Browse), with a link "Browse all reports".
  - Browse `/issues`: the map is shown above the results list on every visit (no toggle;
    remove `view=` from the URL logic). It shows the currently filtered reports. A
    "Skip map, go to the list" link sits before the map for keyboard and screen-reader users.
  - Desktop height ~420px, mobile ~300px. Map still loads lazily inside its section and
    the rest of the page works if tiles fail to load.
- **Browse map (markers):** one marker per issue with coordinates, marker colour by status AND a
  category icon/letter (not colour alone), popup with title, status text, and a link to the
  detail page. A text line says how many filtered issues have no pin and are only in the list.
- **Issue detail:** small non-interactive map with the pin when location exists.
- **Dashboard:** "By district" uses the district labels.
- Leaflet's CSS must be imported; default marker icon path issue avoided by using
  `L.divIcon` markers styled with Tailwind classes.
- Demo works offline except map tiles (they need internet) — the list view and the rest
  of the app must work without tiles. Mention this in the demo checklist.

## v3 features
### F1 — "Already reported nearby"
- `GET /api/issues/nearby?lat=&lng=&radius=` → 200 `Issue[]` of issues whose status is
  `open` or `in_progress`, that have a location within `radius` metres (default 150,
  allowed 10..1000), sorted nearest first, max 5, each with an extra `distance` field
  (whole metres). lat/lng required and inside SARAJEVO_BOUNDS, otherwise 400 with details.
  Route declared before `/:id`. Distance = haversine formula in `server/src/geo.js`
  (one small, commented function; unit-tested with a known distance).
- Report page: when a pin is placed/moved, call nearby (debounced ~400 ms). If results,
  show a panel under the map: "Already reported near this spot" with title, status,
  distance ("about 80 m away"), a "View" link (new tab not needed) and a "Me too" button
  (same once-per-browser rule as the detail page). Announced via aria-live. The user can
  still submit their own report.

### F2 — Before / after photo
- Issue gets `afterPhotoUrl: string|null` (seed: null; old records without the field
  are treated as null).
- `PATCH /api/issues/:id/status` accepts JSON (as now) OR multipart/form-data with fields
  `status`, `note` and optional file `afterPhoto` (same type/size rules as `photo`).
  `afterPhoto` is only allowed when the new status is `resolved` (else 400
  `details.afterPhoto`). A new after photo replaces (and deletes) an older one.
  `DELETE` also removes the after photo file.
- Admin row: when the chosen status is "resolved", show an optional "After photo" file input.
- Issue detail: when both photos exist show them side by side labelled "Before" / "After"
  (stacked on mobile); with only an after photo show it labelled "After the fix". Alt texts.

### F3 — Display settings (accessibility)
- A "Display" control in the header (button opening a small panel, or two toggle buttons
  with `aria-pressed`): **High contrast** and **Larger text**. Saved in localStorage
  (`cityfix.display`), applied as classes on `<html>` (`hc`, `text-lg-mode`) on load before
  first paint is not required, but must apply on first render without flicker of layout.
- Larger text scales the root font size (rem-based layout grows). High contrast: near-black
  text on white, strong borders, underlined links, darker status colours, visible focus,
  map unaffected except its surrounding UI. Must keep WCAG AA (aim for AAA text contrast).
- Respects keyboard use; state announced via `aria-pressed`.

### F4 — CI + lint
- GitHub Actions workflow `.github/workflows/ci.yml`: on push and pull_request, Node 22,
  `npm ci` in server and client (and root), `npm run lint`, `npm test`, `npm run build`.
- ESLint flat config (eslint 9) for client (react, react-hooks plugins) and server (node
  globals). Root `npm run lint` runs both. Fix all lint errors without changing behaviour.
  README gets a CI badge.

## v4 visual redesign — "Swiss + Broadsheet"
> **Superseded by v6 (clean app look) below** — kept for history only.
Inspiration only (no code or prompt text copied): UIGrammer themes "Swiss Poster Grid" and
"Broadsheet Press". Tailwind only, no new UI libraries, no web-font download (offline demo):
- **Type:** headlines in a heavy grotesque (system stack: "Helvetica Neue", Arial, sans-serif,
  bold/black, tight tracking, large sizes); Broadsheet pages use a serif for headlines/body
  (Georgia, "Times New Roman", serif) with small-caps/uppercase kickers and bylines.
- **Swiss shell (all pages):** strict 12-column grid, hairline rules (1px black/near-black),
  flush-left text, generous whitespace, uppercase micro-labels, numbered sections
  ("01 Report", "02 Track"…), flat colour — off-white paper background, near-black ink,
  ONE signal colour (Sarajevo tram red or civic yellow — pick one, AA contrast) plus the
  existing status colours. No gradients, no glass, no heavy shadows, square or 2px corners.
- **Broadsheet pages:** Home = front page (masthead "CityFix Sarajevo" with date line and
  edition-style subline, lead story = the most-upvoted open issue, columns of "latest reports",
  the map as a captioned figure, stats as a "by the numbers" box). Issue detail = article
  (kicker = category + district, headline, byline "Reported by … · date", lede = description,
  status timeline as a dated sidebar, before/after as captioned figures, comments as
  "letters from residents").
- **Swiss pages:** Report, Browse, Track, Dashboard, Admin — grid forms, rule-separated lists,
  big numerals on the dashboard, admin table with hairline rows.
- Keep every feature, every accessibility behaviour (skip links, focus rings, aria, labels,
  status text+icon, reduced motion), high-contrast and larger-text modes (update their CSS so
  they still work), map, 360px responsiveness. Status badges stay text+icon.

## v5 prototype — City status page + transparency (branch proto-status-transparency)
Ideas adapted (no code copied) from public "status page" and "nonprofit transparency" patterns.
### A — City status page `/status` (nav: "05 City status")
- `GET /api/stats/districts` → `[{ district, unresolved, oldestUnresolvedDays, resolvedLast30Days,
  state }]` for all six DISTRICTS in SPEC order. unresolved = open + in_progress.
  oldestUnresolvedDays = whole days since createdAt of the oldest unresolved issue (null if none).
  state: `clear` (0 unresolved) | `needs_attention` (oldestUnresolvedDays ≥ 14) | `in_hand` (else).
- Page: Swiss layout. Headline sentence summarising the city ("2 of 6 districts need attention").
  One row per district with state shown as icon + text + colour, counts, "oldest waiting N days".
  Below: two columns "Recently resolved" (5 newest resolved, by resolution date) and
  "Newly reported" (5 newest). Each item links to the issue.
### C — Dashboard transparency + open data
- `/api/stats` gains: `newThisWeek` (created in last 7 days), `newPreviousWeek` (7–14 days ago),
  `resolvedWithin7DaysRate` (0..1, among resolved issues: time from createdAt to the history
  entry that set `resolved` ≤ 7 days; 0 if none resolved), `medianDaysToResolve` (null if none).
- Dashboard: KPI strip with a delta line ("+3 vs previous week"), one horizontal stacked bar for
  category share (each segment labelled in text below with % — not colour alone), a meter
  "Resolved within 7 days: 68%", "Median time to fix: N days".
- Open data: `GET /api/export.json` and `GET /api/export.csv` — all issues with id,
  trackingCode, title, category, district, status, upvotes, createdAt, updatedAt, lat, lng.
  **No reporterName, no comments** (privacy; say so on the page). CSV escapes quotes/commas/
  newlines correctly; `Content-Disposition: attachment; filename="cityfix-sarajevo.csv"`.
  Dashboard has an "Open data" box with both download links and that privacy note.
- Server tests for all new endpoints and fields; CSV escaping test.

## v6 — Clean app look (replaces v4 visual direction)
The team found v4 too old-fashioned. v6 is a flat, modern "clean app" look (Linear / Vercel /
Stripe dashboards). Visual change only: same features, routes, data, aria and text.
- **Tokens (client/tailwind.config.js):** `paper` #FAFAFA page background, cards white;
  `ink` #111827 text; `muted` #4B5563 secondary text (7.2:1 on paper, 7.6:1 on white);
  `rule` #E5E7EB card borders and dividers; ONE accent `signal` #C4161C / `signal-dark` #8F0F14
  (primary buttons, links, focus ring, active marks; white on signal 6.0:1).
- **Type:** one system sans stack (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
  "Helvetica Neue", Arial, sans-serif`), no serif, no web fonts. Headings font-semibold with tight
  tracking; page h1 text-3xl / sm:text-4xl; KPI numbers text-3xl font-semibold tabular-nums.
- **Shape:** cards and map containers `rounded-xl`, buttons and inputs `rounded-lg`, badges and
  chips `rounded-full`. Flat: borders instead of shadows, no thick black lines anywhere.
- **Components (client/src/index.css):** `.btn-primary` signal; `.btn-secondary` white with gray-300
  border; `.input` gray-300 border; `.card` white + `border-rule` + rounded-xl; `.micro` small
  gray label; focus ring 2px signal, offset 2px.
- **Status badges:** tinted pills with icon + word (open sky-50/sky-800, in progress amber,
  resolved emerald, rejected slate; text ≥ 6.8:1 on its tint). Category tags: gray-100 pill.
- **Layout:** white header with a gray-200 bottom border (not sticky, so it never covers the
  focused element), active nav link as a gray-100 pill; light footer. Section gaps ~2.5rem, card
  padding p-5. High-contrast and larger-text modes keep working (borders turn black in hc).

## v7 — Accounts and two portals (branch accounts-and-portals)

Approved by the team on 6 Dec 2026 from three mockups (citizen home, staff dashboard, sign-in page).

### Why
The site has two kinds of visitor. A **resident** wants to report a problem fast and see it fixed;
a **city staff member** works through the queue. One layout for both looked like an admin panel
to residents. v7 gives each its own portal and replaces the shared `ADMIN_TOKEN` with real accounts.

### Rules that do not change
- **Reporting never needs an account.** Anonymous reports with a tracking code work exactly as before.
- No new npm dependencies. Passwords use Node's built-in `node:crypto` (`scrypt`).
- High-contrast and larger-text modes, keyboard use and WCAG AA contrast keep working everywhere.

### Server contract
- **Users** live in `server/data/users.json` (created from `server/data/users.seed.json` by
  `npm run seed` and on first run, like issues). Shape:
  `{ id, name, email, role: 'resident' | 'staff', municipality: string | null, passwordHash, createdAt }`.
  `passwordHash` is `"<saltHex>:<hashHex>"` from `scrypt(password, salt, 64)`; compare with
  `timingSafeEqual`. The public user shape never contains `passwordHash`:
  `{ id, name, email, role, municipality }`.
- **Sessions:** `POST /login` and `/register` return `{ token, user }`. The token is
  `randomBytes(32).toString('hex')`, kept in an in-memory `Map` token → `{ userId, expiresAt }`
  (7 days). Restarting the server signs everyone out; that is accepted and documented.
  Clients send `Authorization: Bearer <token>`.
- **Endpoints** (`/api/auth`):
  - `POST /register` `{ name, email, password }` → 201 `{ token, user }`; always role `resident`.
    Validation (400 with `details` per field like other routes): name 2–60 chars, email
    `^[^\s@]+@[^\s@]+\.[^\s@]+$` (stored lower-case, trimmed), password ≥ 8 chars.
    Email already used → 409 `{ error: 'An account with this email already exists' }`.
  - `POST /login` `{ email, password }` → 200 `{ token, user }`, or 401
    `{ error: 'Wrong email or password' }` (same message for unknown email and wrong password).
  - `GET /me` → 200 `{ user }` or 401.
  - `POST /logout` → 204 (forgets the token).
- **Middleware:** `attachUser` (runs on every `/api` request; sets `req.user` from a valid token,
  otherwise leaves it undefined, never errors), `requireUser` (401 `{ error: 'Please sign in' }`),
  `requireStaff` (401 if not signed in, 403 `{ error: 'City staff only' }` for residents).
  `requireStaff` replaces `requireAdmin` on `PATCH /api/issues/:id/status` and
  `DELETE /api/issues/:id`. `ADMIN_TOKEN` and `x-admin-token` are removed everywhere.
- **Reports by signed-in residents:** `POST /api/issues` stores `userId` when `req.user` exists;
  `reporterName` defaults to the user's name if the form left it empty.
  `GET /api/issues/mine` (requireUser, declared before `/:id`) returns that user's issues, newest first.
- **Privacy:** `userId` is never sent in any response (issues list, detail, track, nearby, mine,
  export JSON/CSV). Strip it in one place.
- **Status history** records who changed it: history steps get `by: <staff name>` (display only).
- **Demo accounts** (seed): staff *Amra Hodžić*, municipality "Centar municipality"; staff
  *Haris Begić*, "Novi Grad municipality"; resident *Emir* who owns the seed issues reported by
  "Emir". Their demo passwords are listed in README → "Demo accounts" only.

### Client
- **Auth state:** one React context (`AuthContext`) with `user`, `signIn`, `register`, `signOut`.
  Token in `localStorage` key `cityfix.session`; on load it calls `GET /api/auth/me` and clears a
  dead token. `api.js` adds the `Authorization` header when a token exists.
- **Public portal** (`PublicLayout`, everything except `/staff/*`), from the citizen mockup:
  - Header: logo · Home · Browse reports · Track my report · City status · Dashboard;
    right side: "Sign in" link or the user's name menu (My reports, Staff portal if staff,
    Sign out) and the red "Report a problem" button. Display settings stay reachable.
  - Home: hero ("See something broken in Sarajevo? Tell the city.", live "N new reports this
    week · N fixed so far" pill, Report / Browse buttons, tracking-code box) with the live map
    beside it; "What can you report?" category cards linking to `/report?category=…`;
    "Your neighbours care about these" = top 3 open/in-progress by support with working Me too;
    "How it works" 3 steps; dark numbers band (reported / being fixed / fixed %).
  - `/login` (tabs Resident / City staff only change the heading and helper text; same form;
    after sign-in staff go to `/staff`, residents back to `?next=` or `/my-reports`),
    `/register`, `/my-reports` (requires sign-in; server list + the old "this browser" list
    for anonymous reports).
- **Staff portal** (`StaffLayout`, routes under `/staff`, guarded: not signed in → `/login?next=…`,
  resident → a 403 message with a link home), from the dashboard mockup:
  - Top bar: logo, search box (filters the queue), "City staff" pill, user name + municipality,
    Sign out. Left sidebar: Overview · Report queue · Districts · Open data · "← Public site".
  - `/staff` Overview: "Good morning/afternoon, <first name>", 4 KPI cards, map card,
    Most supported list, By status / By category bars, **Needs action** table (unresolved,
    oldest first, waiting ≥ 14 days in red, buttons Start work / Mark fixed / Reject that call
    the status endpoint; Mark fixed may attach an after photo as today).
  - `/staff/queue`: all reports with filters and the existing status/after-photo/delete tools.
  - `/staff/districts`: the district status table. `/staff/data`: open data downloads.
  - `/admin` redirects to `/staff`.
- **Look:** Flowbite-style on top of v6 tokens: gray-50 page, white `rounded-lg`/`rounded-xl`
  cards with gray-200 borders and at most `shadow-sm`, Sarajevo red as the only accent,
  status pills as in v6. No Flowbite package or script: plain Tailwind classes.
