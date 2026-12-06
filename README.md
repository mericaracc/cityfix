[![CI](https://github.com/mericaracc/cityfix/actions/workflows/ci.yml/badge.svg)](https://github.com/mericaracc/cityfix/actions/workflows/ci.yml)

# CityFix Sarajevo

**Report and track urban problems so Sarajevo becomes cleaner, safer and more accessible.**

CityFix Sarajevo is a small full-stack web app for the city of Sarajevo. Residents of its six
districts (Stari Grad, Centar, Novo Sarajevo, Novi Grad, Ilidža, Vogošća) report damaged roads,
garbage, broken streetlights and accessibility barriers, optionally drop a pin on a map, get a
tracking code, and follow every report in public until the city fixes it. Neighbours can add a
"Me too" and comments; city staff update the status with a note at every step.

> **Demo data.** The 18 seeded reports are examples placed at real Sarajevo places (Baščaršija,
> Marijin Dvor, Vrelo Bosne and so on). They are not real reports.

## The problem

Small everyday defects (a pothole, an overflowing bin, a dark underpass, a missing curb ramp)
are easy to ignore for anyone who is not directly affected, but they make the city harder and
less safe for older people, parents with prams and wheelchair users. Reporting them is often
slow or opaque: people do not know where to report, and once they have, they never hear back.

CityFix addresses this with three ideas:

1. **Low barrier**: no account, a two-minute form, an optional photo.
2. **Transparency**: every report and its full status history is public. The tracking code lets
   the reporter check on it at any time.
3. **Community participation**: "Me too" votes and comments show which problems affect many
   people, which helps the city prioritise.

Because the app is about accessibility, the app itself is built to be accessible (see below).

## Features

The site has two portals with their own layout: the **public portal** for residents
(`components/PublicLayout.jsx`: top navigation Home · Browse reports · Track my report · City
status · Dashboard, a "Sign in" link or the user menu, and the red "Report a problem" button) and
the **staff portal** for city staff (`components/StaffLayout.jsx`: top bar with a report search,
left sidebar Overview · Report queue · Districts · Open data · Public site).

**Public portal**

| Page | Path | What it does |
|---|---|---|
| Home | `/` | Hero "See something broken in Sarajevo? Tell the city." with a live "N new reports this week · N fixed so far" pill, Report / Browse buttons, a tracking-code box and the **live map** of every report with a pin; "What can you report?" category cards (open the form with that category); "Your neighbours care about these" (top 3 unfixed reports by "Me too", with a working Me too button); "How it works"; a band with three live numbers |
| Report | `/report` | Accessible form: category radio cards, district dropdown, inline errors, error summary, photo preview, and an **optional map pin** (click the map, or use the keyboard button "Place pin at map centre"). **No account needed.** Shows a tracking code on success and remembers the report in this browser. When a pin is placed, a panel **"Already reported near this spot"** lists open reports within 150 m (nearest first) with a "Me too" button, so people can support an existing report instead of filing a duplicate |
| Browse | `/issues` | Filters (search, district, category, status, sort) kept in the URL query string, so a filtered list can be bookmarked or shared. A **map above the list** (always visible, with a "Skip map, go to the list" link before it) shows one marker per filtered report with a pin: colour = status, letter = category, popup links to the report. A line says how many results have no pin |
| Issue detail | `/issues/:id` | Photo or category icon (when a report is resolved with an **after photo**, "Before" and "After" photos side by side), facts, small map with the pin (if the report has one), status timeline (each staff step shows "by <name>"), "Me too" button (once per browser), comments |
| Track | `/track` | Look up a report by tracking code (case-insensitive) and see the reports sent from this browser |
| City status | `/status` | One row per district: clear, in hand, or **needs attention** (a report has waited 14 days or more), shown with icon + word; a headline such as "4 of 6 districts need attention"; "Recently resolved" and "Newly reported" lists |
| Dashboard | `/dashboard` | Key numbers with "new this week" vs the previous week, resolution rate, a "resolved within 7 days" meter, median time to fix, bars per status and category (plain divs, no chart library), top 5 districts, and the **open data** downloads (CSV and JSON, without reporter names or comments) |
| Sign in | `/login` | Tabs Resident / City staff (they only change the heading and help text; one form). Staff go to `/staff`, residents back to `?next=` or `/my-reports`. The footer link "City staff sign-in" opens the staff tab |
| Register | `/register` | Create a resident account (name, email, password of at least 8 characters) |
| My reports | `/my-reports` | Signed-in residents only: "Saved on your account" (from the server, any device) plus "Sent from this browser" (anonymous reports kept in `localStorage`) |
| 404 | `*` | Friendly "Page not found" |

**Staff portal** (signed-in staff only: visitors are sent to `/login?next=…`, residents see a
"City staff only" page; the server enforces the same rule with 401/403)

| Page | Path | What it does |
|---|---|---|
| Overview | `/staff` | "Good morning, <name>", 4 KPI cards, map of all reports, Most supported, By status / By category bars, and the **Needs action** table (unresolved, oldest first, waiting 14 days or more marked overdue) with **Start work**, **Mark fixed** (optional after photo) and **Reject** buttons |
| Report queue | `/staff/queue` | Every report with the same filters as Browse (the top-bar search lands here): change status with a note, attach an after photo when resolving, delete spam |
| Districts | `/staff/districts` | The district status table of the city status page |
| Open data | `/staff/data` | The CSV and JSON downloads |

`/admin` (the old address) redirects to `/staff`.

**Display settings.** Both portals have two toggle buttons, **High contrast** and **Larger text** (public: top strip of the header; staff: bottom of the sidebar). They are saved in this browser (`localStorage`, key `cityfix.display`) and applied as classes on `<html>`.

## Accessibility features

- Semantic landmarks (`header`, `nav`, `main`, `footer`) and exactly one `h1` per page.
- "Skip to content" link, visible focus ring on every interactive element, fully keyboard usable.
- After each route change, focus moves to `<main>` and the tab title changes, so keyboard and
  screen-reader users land at the start of the new page. The focus logic is in
  `hooks/useFocusOnNavigate.js`, used by both layouts (`components/PublicLayout.jsx` and
  `components/StaffLayout.jsx`); tab titles come from `hooks/useDocumentTitle.js`.
- Headers are not sticky, so they never cover the element that has keyboard focus (WCAG 2.4.11).
- Forms: every field has a `<label>`, hints and errors are linked with `aria-describedby`, invalid
  fields get `aria-invalid`, and an error summary with `role="alert"` receives focus and links to
  each field.
- Category choice uses real radio buttons (visually hidden, styled as cards), so arrow keys work.
- Status is never shown by colour alone: every badge has an icon **and** a word.
- Loading messages use `role="status"`, result counts and confirmations use `aria-live="polite"`.
- Images have alt text; decorative SVG icons are `aria-hidden`.
- Dashboard bars are hidden from screen readers; the numbers are written out as text.
- Respects `prefers-reduced-motion`; sizes use `rem`, so browser text zoom scales the UI.
- Maps are never the only way in: the pin is optional, the Browse list shows every report (a skip link
  jumps past the map to it), the map has an accessible name, markers show status as colour **and** a category letter
  and have a text `title`, a legend explains them in words, and keyboard users can place a pin with
  a button instead of clicking.
- Display settings in the header: high contrast (black on white, underlined links, stronger borders and focus) and larger text (bigger root font size), both announced with `aria-pressed`.
- Contrast meets WCAG AA: body text 17.7:1, secondary gray text 7.6:1 on white, the red accent
  6.0:1, white on the red button 6.0:1 (values in `client/tailwind.config.js`).
- The sign-in tabs are real ARIA tabs (arrow keys move between them); the user menu is a button
  with `aria-expanded` and a plain list of links.
- Responsive down to 360 px; the wide staff tables scroll sideways and are keyboard-scrollable, and
  the staff sidebar folds behind a "Menu" button on small screens.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| UI | React 18 | Components and state, as covered in class |
| Routing | react-router-dom 6 | Client-side pages with real URLs (`/issues/:id`, query-string filters) |
| Styling | Tailwind CSS 3 | Utility classes keep styles next to the markup; responsive prefixes (`sm:`, `lg:`) |
| Build / dev server | Vite 5 | Fast dev server with a proxy to the API; production build to `client/dist` |
| API | Node.js 22+ and Express 5 (ES modules) | Small REST API; Express 5 forwards errors from async handlers automatically |
| Uploads | multer | Parses `multipart/form-data` for the optional photo |
| Config | dotenv | Reads `server/.env` (port) so settings are not hard-coded |
| CORS | cors | Lets the API be called from another origin; in development the Vite proxy makes calls same-origin anyway |
| Maps | leaflet 1.9 + react-leaflet 4 | The only additions beyond the course stack. Leaflet is the standard small open-source map library and react-leaflet wraps it as React components (`MapContainer`, `TileLayer`, `Marker`). The map pictures come from free OpenStreetMap tiles, so **maps need an internet connection** (see limitations) |
| Storage | JSON files via `fs/promises` (`db.json` for issues, `users.json` for accounts) | No database to install, so the demo starts with one command |
| Tests | `node:test`, `node:assert`, supertest | Built into Node; supertest calls the Express app without opening a port |
| Dev tooling | concurrently | `npm run dev` starts server and client together |
| Linting | ESLint 9 (flat config) with eslint-plugin-react and eslint-plugin-react-hooks | Catches mistakes and rule-of-hooks errors before they reach the browser |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | On every push and pull request: install, lint, test, build on Node 22 |

No TypeScript, no state library, no chart library, and no map service key or account: every team
member can read every line.

## Architecture

```
 Browser (React app, http://localhost:5180)
   │  pages/ and components/ call functions in src/api.js
   │  fetch('/api/...')            <img src="/uploads/...">
   ▼
 Vite dev server :5180 ── proxy /api and /uploads ──┐
                                                     ▼
 Express app :4000 (server/src/app.js)
   cors → express.json → static /uploads → routes → JSON 404 → error handler
   │
   ├─ middleware/auth.js (attachUser: Bearer token → req.user; requireUser, requireStaff)
   ├─ routes/auth.js ── auth/passwords.js (scrypt), auth/sessions.js (in-memory tokens)
   ├─ routes/issues.js ── validation.js (check input)
   │                    ├─ constants.js (district ids, Sarajevo bounds)
   │                    ├─ photos.js (multer: photo in memory, saved after validation)
   │                    └─ trackingCode.js
   ├─ routes/stats.js ── stats.js (pure functions: dashboard numbers, district status)
   ├─ routes/export.js ── export.js (open data: allowed fields, CSV)
   ▼
 store.js  ── readIssues() / updateIssues(change), readUsers() / updateUsers(change)
   │           (one promise queue, temp file + rename)
   ▼
 server/data/db.json   server/data/users.json   server/uploads/<uuid>.jpg|png|webp
```

In production (`npm run build && npm start`) there is no Vite: Express serves the built React app
from `client/dist` on the same port and returns `index.html` for unknown GET paths, so React Router
handles URLs such as `/issues/123`.

## Folder structure

```
cityfix/
├── .github/workflows/ci.yml  # CI: lint, test, build
├── package.json              # root scripts (concurrently)
├── SPEC.md                   # specification
├── docs/
│   ├── STUDY_GUIDE.md        # how everything works + likely exam questions
│   └── DEMO_SCRIPT.md        # 7-minute presentation plan
├── server/
│   ├── package.json
│   ├── eslint.config.js      # ESLint flat config (Node globals)
│   ├── .env.example          # PORT=4000
│   ├── data/seed.json        # 18 demo issues at real Sarajevo places (committed); db.json is created from it
│   ├── data/users.seed.json  # 3 demo accounts with scrypt password hashes (committed); users.json is created from it
│   ├── scripts/seed.js       # resets db.json and users.json from the seed files (issue dates shifted to today)
│   ├── uploads/              # uploaded photos (git-ignored except .gitkeep)
│   ├── src/
│   │   ├── index.js          # starts the server
│   │   ├── app.js            # builds the Express app (exported for tests)
│   │   ├── config.js         # .env loading, paths, limits
│   │   ├── constants.js      # categories, statuses, sort options, districts, Sarajevo bounds, text limits
│   │   ├── geo.js            # haversine distance in metres (nearby reports)
│   │   ├── store.js          # JSON file persistence (issues and users) with a write queue
│   │   ├── users.js          # public user shape (no password hash), find user by id
│   │   ├── auth/passwords.js # hashPassword / verifyPassword with scrypt
│   │   ├── auth/sessions.js  # sign-in tokens in an in-memory Map, 7-day expiry
│   │   ├── validation.js     # input validation (incl. district id and map pin), ValidationError
│   │   ├── photos.js         # multer setup, save/delete photo files
│   │   ├── trackingCode.js   # unique CF-XXXXXX codes
│   │   ├── routes/auth.js    # /api/auth: register, login, me, logout
│   │   ├── routes/issues.js  # /api/issues endpoints
│   │   ├── stats.js          # dashboard numbers and district status (pure functions)
│   │   ├── export.js         # open data: export fields and CSV
│   │   ├── routes/stats.js   # /api/stats, /api/stats/districts
│   │   ├── routes/export.js  # /api/export.json, /api/export.csv
│   │   └── middleware/       # auth.js (attachUser, requireUser, requireStaff), errorHandler.js
│   └── test/                 # issues, nearby, geo, admin, auth, stats, transparency tests + helpers
└── client/
    ├── eslint.config.js      # ESLint flat config (React, hooks)
    ├── package.json, vite.config.js, tailwind.config.js, postcss.config.js, index.html
    └── src/
        ├── main.jsx, App.jsx # entry point and routes
        ├── api.js            # every fetch call
        ├── constants.js      # categories, statuses, districts (id + label), map bounds/centre, limits
        ├── mapIcons.js       # L.divIcon markers (status colour + category letter)
        ├── validation.js     # client-side form validation (mirrors the server)
        ├── format.js         # dates, relative time, percentages
        ├── index.css         # Tailwind layers, focus ring, buttons, display modes
        ├── auth/             # AuthContext (who is signed in), RouteGuards (RequireUser, RequireStaff), redirects (?next=)
        ├── hooks/            # useFetch, useStoredState, useDocumentTitle, useFocusOnNavigate, useIssueFilters, useDisplaySettings
        ├── pages/            # one component per route (public pages and Staff*Page.jsx)
        └── components/       # PublicLayout, StaffLayout and reusable UI pieces; CityMap, LocationPicker, IssuesMap are the map parts
```

## Getting started

Requirements: **Node.js 22 or newer** (the server uses `node --watch` and `node --test` with a
glob pattern) and npm.

```bash
npm run install:all                    # installs root, server and client dependencies
cp server/.env.example server/.env     # optional: only sets the port
npm run seed                           # loads the 18 demo reports and the 3 demo accounts
npm run dev                            # starts API and client together
```

- Client: http://localhost:5180
- API: http://localhost:4000 (for example http://localhost:4000/api/health)
- Staff portal: sign in at http://localhost:5180/login with a staff account from
  [Demo accounts](#demo-accounts); staff land on `/staff`.

Without `server/.env` the server uses port 4000. If `db.json` or `users.json` is missing it is
created from the seed data on the first request that needs it.

## Demo accounts

| Name | Role | Municipality | Email | Password |
|---|---|---|---|---|
| Amra Hodžić | staff | Centar municipality | `amra@cityfix.demo` | `amra-demo-2026` |
| Haris Begić | staff | Novi Grad municipality | `haris@cityfix.demo` | `haris-demo-2026` |
| Emir | resident (owns the seed reports by "Emir") | | `emir@cityfix.demo` | `emir-demo-2026` |

**Demo only.** These passwords are public, so change them (or replace `users.seed.json`) before
any real deployment. The seed file stores only scrypt hashes, never the passwords. Anyone can
register a resident account at `/register`; staff accounts exist only in the seed file.
Reporting a problem never needs an account.

## Scripts (run from the project root)

| Command | What it does |
|---|---|
| `npm run install:all` | `npm install` in root, `server/` and `client/` |
| `npm run dev` | Server with `node --watch` on :4000 and Vite on :5180, side by side |
| `npm run seed` | Resets `server/data/db.json` and `server/data/users.json` to the demo data (photos in `uploads/` are kept; registered accounts are removed) |
| `npm run lint` | ESLint for server and client (0 problems expected) |
| `npm test` | Runs the server test suite (`node --test`) |
| `npm run build` | Builds the React app into `client/dist` |
| `npm start` | Starts the server only; serves the built client if `client/dist` exists |

## API reference

All endpoints are under `/api` and return JSON. Text fields are trimmed. Validation errors return
`400 { "error": "Validation failed", "details": { "<field>": "<message>" } }`.

| Method | Path | Body / query | Success | Errors |
|---|---|---|---|---|
| GET | `/api/issues` | `?category=&status=&district=&q=&sort=newest\|oldest\|upvotes` | 200 `Issue[]` | 400 unknown category, status, district or sort |
| GET | `/api/issues/nearby` | `?lat=&lng=&radius=` (lat/lng required, inside the Sarajevo box; radius 10–1000 m, default 150) | 200 `Issue[]`: open or in-progress reports with a pin within the radius, nearest first, max 5, each with a `distance` in metres | 400 |
| GET | `/api/issues/mine` | header `Authorization: Bearer <token>` | 200 `Issue[]`: the signed-in user's reports, newest first | 401 |
| GET | `/api/issues/:id` | | 200 `Issue` | 404 |
| GET | `/api/issues/track/:code` | code is case-insensitive, surrounding spaces ignored | 200 `Issue` | 404 |
| POST | `/api/issues` | `multipart/form-data` (or JSON): `title` 5–100, `description` 10–1000, `category`, `district` (an id, see below), `address` 3–150, `reporterName` 0–60 (default "Anonymous", or the account name when signed in), optional `photo` (JPG/PNG/WebP, max 3 MB), optional map pin: text fields `lat` and `lng` (or JSON `location: { lat, lng }`) | 201 `Issue` | 400 |
| POST | `/api/issues/:id/upvote` | | 200 `{ upvotes }` | 404 |
| POST | `/api/issues/:id/comments` | JSON `{ author?, text }` (text 1–500) | 201 `Comment` | 400, 404 |
| PATCH | `/api/issues/:id/status` | staff only: header `Authorization: Bearer <token>`; JSON `{ status, note? }` (note max 200), **or** `multipart/form-data` with `status`, `note` and an optional file `afterPhoto` (same type and size rules as `photo`; only allowed when status is `resolved`, otherwise `details.afterPhoto`; a new one replaces the old). The new history step gets `by`: the staff member's name | 200 `Issue` | 400, 401, 403, 404 |
| DELETE | `/api/issues/:id` | staff only: header `Authorization: Bearer <token>` | 204 (photo and after photo files deleted too) | 401, 403, 404 |
| GET | `/api/stats` | | 200 `{ total, byStatus, byCategory, resolutionRate, topDistricts, newThisWeek, newPreviousWeek, resolvedWithin7DaysRate, medianDaysToResolve }` | |
| GET | `/api/stats/districts` | | 200 `[{ district, unresolved, oldestUnresolvedDays, resolvedLast30Days, state }]` for all six districts; `state` is `clear`, `in_hand` or `needs_attention` (oldest unresolved report waited 14 days or more) | |
| GET | `/api/export.json` | | 200 every report with only `id, trackingCode, title, category, district, status, upvotes, createdAt, updatedAt, lat, lng` (no reporter names, comments or `userId`) | |
| GET | `/api/export.csv` | | 200 the same as a CSV download (`cityfix-sarajevo.csv`), starting with a UTF-8 BOM; cells starting with `=`, `+`, `-` or `@` are neutralised against spreadsheet formula injection | |
| POST | `/api/auth/register` | JSON `{ name, email, password }` (name 2–60, valid email, password at least 8 characters) | 201 `{ token, user }`, always role `resident` | 400, 409 email already used |
| POST | `/api/auth/login` | JSON `{ email, password }` | 200 `{ token, user }` | 401 `Wrong email or password` (same for unknown email) |
| GET | `/api/auth/me` | header `Authorization: Bearer <token>` | 200 `{ user }` | 401 |
| POST | `/api/auth/logout` | header `Authorization: Bearer <token>` | 204 (the token stops working) | |
| GET | `/api/health` | | 200 `{ ok: true }` | |

- **Districts are ids.** The API accepts and returns the id: `stari-grad`, `centar`,
  `novo-sarajevo`, `novi-grad`, `ilidza`, `vogosca`. The UI shows the label (Stari Grad, Centar,
  Novo Sarajevo, Novi Grad, Ilidža, Vogošća). `district` in a request must be one of the ids (400
  otherwise; an empty filter means "all"), and `?district=` matches exactly.
- **Map pin.** `location` is `{ lat, lng }` or `null` on every issue. When creating an issue send
  both `lat` and `lng` or neither (multipart forms send them as two text fields, which the server
  converts to numbers). Both must lie inside the Sarajevo box, latitude 43.78 to 43.92 and
  longitude 18.20 to 18.50; otherwise `400` with `details.location`. A report without a pin is
  fine (district and address are enough).
- **Accounts.** `user` is `{ id, name, email, role: "resident" | "staff", municipality }`; the
  password hash is never sent. Send the token from register or login as
  `Authorization: Bearer <token>`. Protected routes answer `401 { "error": "Please sign in" }`
  without a valid token and `403 { "error": "City staff only" }` for residents. A report made while
  signed in is linked to the account (for `/api/issues/mine`), but the owner's `userId` is never
  included in any response or in the open-data export.
- **After photo.** Every issue has `afterPhotoUrl` (a string or `null`; older records without the field count as `null`).
- `q` searches title, description, address, district id, district label and tracking code, ignoring
  case, so both "Ilidža" and "ilidza" find reports in that district.
- Unknown `/api` or `/uploads` paths return `404 { "error": "Not found" }`. Malformed JSON returns
  400. Any unexpected error returns `500 { "error": "Internal server error" }`; the stack trace is
  logged on the server only.

The full issue object is described in `SPEC.md` (Domain section).

## Testing

```bash
npm test
```

More than 80 API tests in `server/test/` (`node:test` + supertest). Each test file points the server at a
fresh temporary folder (`DB_FILE`, `USERS_FILE`, `UPLOADS_DIR` environment variables) and resets it to the seed
data before each test, so the real `db.json` is never touched. They cover filtering by district id, sorting and
search (including district labels), map-pin validation (none, JSON, multipart text, one coordinate only, out of bounds, not a number), tracking codes, creating issues with and without photos, photo type and size limits,
validation messages, the haversine distance and the nearby endpoint, after photos, 10 concurrent upvotes (none lost), comments, accounts (register, login, wrong password, logout, 401 for visitors and 403 for residents on staff actions, "my reports", no `userId` or `passwordHash` in any response or export), status
changes with history, deletion including the photo file, stats, JSON 404s, malformed JSON, and a
check that every seeded issue passes the same validation as a new report.

`npm run lint` checks both projects, and the same lint, test and build steps run on GitHub Actions for every push and pull request. The client has no automated tests; it is checked manually in the browser (for example
keyboard-only use and narrow screen widths).

## Production build

```bash
npm run build && npm start
```

Then open http://localhost:4000. Express serves the API, the uploaded photos and the built React
app from one port.

## Design decisions and honest limitations

- **JSON file instead of a database.** Zero setup and easy to inspect, which suits a course demo.
  `store.js` serialises all writes through a promise queue and writes to a temp file before an
  atomic rename, so concurrent requests in **one** Node process cannot lose updates or leave a
  half-written file. It would not scale to many users or several server processes; the whole file
  is read and rewritten on every change.
- **Upvotes are limited on the client only.** The browser remembers voted issue ids in
  `localStorage`; the server accepts any upvote request. Clearing storage or calling the API
  directly allows repeat votes. Good enough to signal support, not a real vote.
- **Simple accounts.** Passwords are hashed with Node's built-in `scrypt` (random salt per user,
  compared with `timingSafeEqual`). Sign-in tokens live in memory only (a `Map`, 7 days), so
  restarting the server signs everyone out. There is no password reset, no email confirmation and
  no limit on login attempts. Staff accounts are created only through the seed file. Use HTTPS in
  any real deployment, otherwise tokens and passwords travel in plain text.
- **Accounts are optional.** Reporting stays anonymous on purpose (low barrier). Anonymous
  reports are remembered in the browser's `localStorage` only; reports made while signed in are
  listed under "My reports" on any device.
- **Maps need internet.** The map pictures (tiles) are loaded from OpenStreetMap, so offline the
  map area stays grey. Everything else still works, and the Browse list shows every report.
  The pin is optional on purpose: a keyboard or screen-reader user can always report with
  district and address alone, and reports without a pin appear only in the list. There is no
  automatic geolocation (GPS) and no address-to-coordinates search; the pin is placed by hand.
  Tiles come from the public OpenStreetMap server, fine for a demo but not meant for heavy traffic.
- **Sarajevo only.** The six districts and the map bounds are fixed in `constants.js` (server and
  client copies that must be kept in sync by hand).
- **Validation is duplicated.** The client validates for fast feedback, the server validates
  because the client can never be trusted. The limits exist in both `constants.js` files and must
  be kept in sync by hand.
- **No rate limiting or spam filtering** beyond staff deletion.

## Future work

- Geolocation ("use my location") and address search for the pin, and a self-hosted or paid tile
  service for heavy use.
- Notifications by email or push when a followed report changes, password reset, and an admin
  screen for creating staff accounts.
- Sessions in a database (so a restart keeps people signed in) and a limit on login attempts.
- Server-side protection against repeated votes and spam (rate limiting).
- A real database (for example SQLite or PostgreSQL) for multiple users and servers.
- Automated browser tests for the client, including accessibility checks.
- Multilingual interface so more residents can participate.
