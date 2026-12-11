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
  Map: `leaflet` + `react-leaflet` v4. Nothing else.
- Server: Node.js 22+ + Express 4 (ES modules) + `dotenv` + `cookie-parser`.
  Passwords hashed with Node's built-in `crypto.scrypt` (no bcrypt dependency).
- Storage: JSON files in `server/data/`, read/written only through
  `server/src/store.js`, writes serialized by a promise queue.
- Tests: `node:test` + `node:assert` + `supertest` (server).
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
- Category colors (pins, chips, icons): roads coral `#FF5A5F`, garbage cyan `#22D3EE`,
  streetlights lime `#A3E635`, accessibility violet `#A78BFA`.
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

## Out of scope for phase 1
Creating/updating reports, tracking page, support ("me too"), photos, display
settings, CSV export. Planned for later phases.
