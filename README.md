# CityFix

CityFix helps Sarajevo residents work toward a cleaner, safer and more accessible city. A resident can mark a broken ramp, overflowing bin, pothole or faulty streetlight on a map, add a photo and follow the repair with a tracking code. Neighbors can support the same report, staff can post updates, and everyone can see what has been fixed.

[Live demo script](docs/DEMO_SCRIPT.md) · [Code tour](docs/CODE_TOUR.md) · [How CityFix works](docs/ARCHITECTURE.md)

## What you can do

- **Explore** the Sarajevo map and Recent reports together. Select Roads, Garbage, Streetlights, Accessibility or Icy roads to filter both. Select the same category again to clear it, or choose **Clear filters** to show every report. **All** resets only the status. Click a count bubble to zoom in. Click a pin, or choose **Show on map** on a card, to see its photo, details and **Me too** over the map. The home statistics stay citywide.
- **Report a problem** as a resident. Drop or drag a pin, use your location or choose a neighborhood. Add a title, description and optional photo. Reports and account names with English or Bosnian swear words are refused.
- **Avoid duplicates** by checking open and in-progress reports of the same category within 150 m. Press **Me too** to support another resident’s report, or press again to withdraw support.
- **Track a repair** publicly by code. Read the status history and compare before and after photos. Residents see their newest reports above the form on the **Report** page and can open **My reports** by selecting their name.
- **Manage the queue** as staff. Review resident photos, filter by status or category, change a status, leave a public note, attach a repair photo, reopen a report or delete it after a confirmation.
- **Get notified** when staff update a report you made or supported. Open the bell and select **Mark all as read** to clear the unread count.
- **Say it is still broken** on a fixed report. If its author says so, or two residents do, the report reopens. Staff and other people following the report get a notification.
- **Switch language** between English and Bosnian (EN | BS in the top bar). The browser remembers your choice.
- **Check City status** for totals, recent fixes, average repair time, category and neighborhood breakdowns, and the five most supported unfinished reports.

### Screenshots

![CityFix home page in the dark theme: the weather strip, five category filters, a 3D night map of central Sarajevo with category pins and the list of recent reports](docs/screenshots/home-dark.png)

| Light theme | Phone |
|---|---|
| ![CityFix home page in the light theme with the light map and the same report pins](docs/screenshots/home-light.png) | ![CityFix home page on a phone: header with Report a problem, category buttons and the night map with pins](docs/screenshots/phone-dark.png) |

Screenshots of the running app with the presentation data (`npm run demo`).

## Run locally

Use Node.js 22 (22.12 or later in the 22 series) and npm. Run the shell commands from the project root.

The database is SQLite, a single file that better-sqlite3 opens inside the server process. There is no database server to install. The server creates `backend/data/cityfix.db` and its tables on first start. Tests use a separate file, `backend/data/cityfix-test.db`. Foreign keys link votes, history and impact rows to their report and user, UNIQUE constraints stop duplicate emails, tracking codes and votes, and indexes cover the most common lookups. The tables are created with `CREATE TABLE IF NOT EXISTS`, so there are no migrations. If the table structure changes, the server stops with a message instead of guessing: delete the `.db` file in `backend/data` and run `npm run seed`.

### 1. Install

`npm run install:all` runs `npm install` in the root, `backend/` and `frontend/` packages.

```sh
npm run install:all
```

### 2. Load optional demo data

**Seeding replaces all CityFix rows in `cityfix.db`.** It restores the sample photos and leaves other uploaded files on disk. Stop Express before reseeding.

```sh
npm run seed
```

Skip this step on later runs to keep your reports and accounts.

### 3. Start the backend and the frontend in two terminals

The backend (`backend/`, Express + SQLite) and the frontend (`frontend/`, React + Vite) are separate projects on separate ports. Start each one from its own folder:

| Terminal | Command | Port | Check |
| --- | --- | --- | --- |
| 1 · Backend | `cd backend && npm run dev` | 4000 | [Express health](http://127.0.0.1:4000/api/health) returns `{"ok":true}`. |
| 2 · Frontend | `cd frontend && npm run dev` | 5180 | Open [CityFix](http://127.0.0.1:5180) and [check the proxy](http://127.0.0.1:5180/api/health). |

From the project root, `npm run dev:backend` and `npm run dev:frontend` do the same. The backend only answers `/api` and `/uploads`; it serves no pages. Vite forwards `/api` and `/uploads` from port 5180 to port 4000.

Stop either terminal independently with Ctrl+C. Restarting Express clears in-memory sessions. Saved reports stay in SQLite. If you prefer a single terminal, run `npm run dev` once with both ports free.

See [How CityFix works](docs/ARCHITECTURE.md) for the request flow, folder guide and troubleshooting.

### Isolated presentation

Run `npm run demo` from the root. Wait for the API and Vite to start, then open [the presentation](http://127.0.0.1:5182/status). The first run creates `backend/data/cityfix-demo.db` and `backend/demo-uploads/`. The demo starts with 16 reports, including 5 fixed. Later runs keep rehearsal changes.

For separate terminals use `npm run demo:backend` and `npm run demo:frontend`. Both environments bind to `127.0.0.1`. The presentation uses ports 4001 and 5182, a separate cookie and its own browser storage. Follow the [demo script](docs/DEMO_SCRIPT.md).

### Demo accounts

The seed adds four volunteer events marked **[Demo]**. Two are upcoming and two have fictional results for the environmental impact panel. To add just these examples to an existing local database, run `node --import tsx scripts/demoEvents.ts` from the `backend` directory. The script skips examples that already exist.

The seed creates these **demo-only** accounts and 16 sample reports. It also creates 51 residents who count toward support totals and cannot sign in. The passwords below are public. Use them only for the local course demo.

| Person | Portal | Email | Password |
| --- | --- | --- | --- |
| Lejla Hadžić | Staff · `/admin/signin` | `admin@cityfix.ba` | `Admin2026!` |
| Amra Kovačević | Resident · `/signin` | `amra@example.com` | `Resident2026!` |
| Emir Delić | Resident · `/signin` | `emir@example.com` | `Resident2026!` |

For any installation other than the class demo, copy `backend/.env.example` to `backend/.env` and set your own staff password as `CITYFIX_ADMIN_PASSWORD=…` before `npm run seed` or `npm run demo:reset`. The seed then uses your password. `backend/.env` is git-ignored.

Try **Track** with `CF-K3SZ62` to see a seeded report without signing in.

### All root scripts

| Command | What it does |
| --- | --- |
| `npm run install:all` | Install all three packages. |
| `npm run seed` | Replace app data with the demo rows. Hash the passwords and shift the newest report to one hour ago. |
| `npm run demo` | Start the isolated presentation API and frontend together. |
| `npm run demo:backend` | Start the presentation API on 4001. |
| `npm run demo:frontend` | Start the presentation UI on 5182. |
| `npm run demo:reset` | After stopping the presentation, replace only its rows and remove its non-sample uploads. The regular development database and photos are untouched. |
| `npm run dev:backend` | Run Express with `tsx watch` on port 4000. |
| `npm run dev:frontend` | Run Vite on port 5180. |
| `npm run dev` | Start both development commands with concurrently. |
| `npm test` | Run server test files one at a time against `cityfix-test.db`, then run the React tests with Vitest. |
| `npm run typecheck` | Run `tsc --noEmit` on the server, scripts and tests. |
| `npm run lint` | Run `tsc --noEmit` on the server, then `oxlint` on the client. |
| `npm run build` | Run `tsc -b` to check the frontend, then `vite build` to write `frontend/dist/`. |
| `npm start` | Run the Express API with `tsx` on port 4000, without watching files. |

## Technology choices

| Tool | Job in CityFix |
| --- | --- |
| TypeScript 7 | Describes reports, users and API results in both packages. |
| Node.js, Express 4 and tsx | Run the TypeScript API. Express matches routes and checks sessions and roles. Node provides scrypt for passwords. |
| SQLite and better-sqlite3 | Store users, reports, history, votes and notifications in one file. Queries are SQL with `?` placeholders, run with `db.prepare(sql).run/get/all`. |
| React 19 and React Router 7 (`react-router`) | Render components and open pages by URL, including direct links to reports. |
| Vite 8 and concurrently | Vite serves and builds the client. Concurrently starts both development processes. |
| Global CSS and CSS Modules | [frontend/src/index.css](frontend/src/index.css) sets themes and shared rules. Components use local classes such as [ReportCard.module.css](frontend/src/components/ReportCard.module.css). |
| MapLibre GL JS 6 and OpenFreeMap | Draw the night map, 3D buildings, clusters and heatmap. The map credits OpenFreeMap, OpenMapTiles and OpenStreetMap. |
| dotenv, cookie-parser and Multer | Load server settings, read cookies and accept photo uploads. |
| Node test runner, strict assertions and Supertest | Send requests to the Express app and check responses against a separate test database file. |
| Vitest, Testing Library and jsdom | Test React controls by role and label in a simulated browser. |
| TypeScript compiler and oxlint | Check types and flag issues such as unused code and React Hook mistakes. |

## API

Paths below include the full prefix. **Public** means no sign-in is required. Protected routes require the `cf_session` cookie. Send JSON unless uploading a file, in which case use `multipart/form-data`. Responses are JSON except for logout and photo files. API errors use `{"error":"message"}`.

| Method | Path | Auth | Input and successful result |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | 200 `{ok:true}` |
| POST | `/api/auth/register` | Public | `name, email, password` → 201 `{user}` and a new resident session |
| POST | `/api/auth/login` | Public | `email, password, portal` (resident or admin) → 200 `{user}` and a session |
| POST | `/api/auth/logout` | Public | 204, clears the cookie and ends the session if present |
| GET | `/api/auth/me` | Public | 200 `{user}` or `{user:null}` |
| GET | `/api/reports` | Public | Optional `?category=roads` → 200 `{reports, stats}`, newest first. The API filter also applies to stats. |
| POST | `/api/reports` | Resident | `title, description, category, lat, lng`, optional `photo` file and optional `requestId` (8–64 ASCII letters, digits or hyphens) → 201 `{report}` with code. Same resident retrying with the same `requestId` → 200 `{report, duplicate:true}` |
| GET | `/api/reports/nearby` | Public | Requires `lat`, `lng` and `category` query parameters → 200 `{reports}` within 150 m, same category, open or in progress |
| GET | `/api/reports/mine` | Resident | 200 `{reports}` by this resident, newest first |
| GET | `/api/reports/:code` | Public | 200 `{report}` including history, case-insensitive lookup |
| POST | `/api/reports/:code/support` | Resident | Add support once → 200 `{supporters, supportedByMe:true}`. Supporting your own report returns 403. |
| DELETE | `/api/reports/:code/support` | Resident | Remove support → 200 `{supporters, supportedByMe:false}` |
| DELETE | `/api/reports/:code` | Resident | Author only: delete own report, its history and photos → 204. Another resident's report returns 404. |
| GET | `/api/admin/summary` | Admin | 200 `{counts:{byStatus, byCategory}, photosToReview, users:{residents, admins}}` |
| GET | `/api/admin/reports` | Admin | Optional `status` and `category` query filters → 200 `{reports}` in queue order |
| PATCH | `/api/admin/reports/:code` | Admin | `status, note` and optional file `afterPhoto` only when moving to `fixed` → 200 `{report}` |
| PATCH | `/api/admin/reports/:code/photo` | Admin | `action` of `approve` or `remove` for a pending photo → 200 `{report}` |
| DELETE | `/api/admin/reports/:code` | Admin | Delete any report, its history and photos → 204 |
| POST | `/api/admin/alert` | Admin | `message` of 1–300 characters → 200 `{sent}`: one notification per account that can sign in, plus a public copy |
| GET | `/api/notifications` | Signed in | 200 `{notifications, unread}`: own, newest first, max 50 |
| POST | `/api/notifications/read` | Signed in | Mark all own notifications read → 200 `{unread:0}` |
| GET | `/api/notifications/public` | Public | 200 `{alerts}`: the 20 newest staff alerts, for guests |
| POST | `/api/reports/:code/still-broken` | Resident | Only on `fixed` reports → 200 `{report}`. The author or two residents can reopen it. |
| GET | `/api/status` | Public | 200 `{totals, fixedLast30Days, avgDaysToFix, byNeighborhood, byCategory, topOpen}` |
| GET | `/api/weather` | Public | 200 `{location, current:{temperature, feelsLike, humidity, precipitation, snowfall, windSpeed}, icyRisk}` from Open-Meteo, cached for 10 minutes. `icyRisk` is true at 1 °C or below with rain or snow. 502 if Open-Meteo fails. |
| GET | `/api/community/follows` | Resident | 200 `{names}`: followed neighborhoods |
| POST | `/api/community/follows` | Resident | `name` (one of the 35 neighborhoods), `follow` (boolean) → 200 `{names}` |
| GET | `/api/community/ratings` | Admin | 200 `{ratings}`: residents' ratings of fixed reports |
| GET | `/api/community/ratings/:code` | Resident | Author of a fixed report → 200 `{rating}` or `{rating:null}` |
| POST | `/api/community/ratings/:code` | Resident | Author of a fixed report: `stars` 1–5, optional `comment` up to 500 characters → 200 `{rating}` |
| GET | `/api/civic` | Public | 200 `{events, impact, places, today}`: volunteer events, their totals and accessible places |
| POST | `/api/civic/events` | Admin | `title, meeting, day, lat, lng` → 201 `{id}` |
| POST | `/api/civic/events/:id/join` | Resident | `join` (boolean) → 204. Closed events return 409. |
| POST | `/api/civic/events/:id/finish` | Admin | `kg, trees, hours, sites, parks` as whole numbers → 204, on or after the event day |
| POST | `/api/civic/places` | Admin | `name, kind` (Ramp, Lift, Accessible parking or Accessible toilet), `lat, lng` → 201 `{id}` |
| POST | `/api/civic/places/:id` | Resident | `available` (boolean) → 204, replaces your own observation |
| GET | `/uploads/<filename>` | Author or staff for pending photos, otherwise public | 200 image at the URL returned in `photo` or `afterPhoto` |

- Categories are `roads`, `garbage`, `streetlights`, `accessibility` and `icy_roads`. Titles take 5–80 characters and descriptions 10–1000 after trimming. JSON coordinates must be numbers within latitude 43.82–43.88 and longitude 18.30–18.45. The nearest of 35 centers determines the neighborhood.
- Codes start with `CF-` followed by six uppercase letters or digits. An unknown code returns 404 with “No report with this tracking code”.
- The queue sorts `open`, `in_progress`, then `fixed`. Within a status, higher support comes first, then older reports. Any change to a different status needs a public note of 3–200 trimmed characters.
- Report list stats include `total`, `open`, `inProgress`, `fixed` and `avgDaysToFix`. With no timed fixes the list returns 0 for the average, while City status returns `null`. The admin summary uses `in_progress` in `counts.byStatus`.

## Security and privacy

- **Passwords.** The server derives a hash using Node’s scrypt and a fresh random salt per account. It uses `timingSafeEqual` to compare keys. The runtime database stores the salt and hash. User responses contain only `id`, `name`, `email`, `role` and the sign-up date.
- **Sessions.** The browser gets a random 32-byte ID in an eight-hour `HttpOnly`, `SameSite=Lax` cookie. Page scripts cannot read that cookie. The server holds the session in memory and checks the current user and role on protected requests.
- **Portals.** Registration creates residents only. Login checks the requested portal against the stored role. A mismatch returns 403, “This account cannot sign in here”. A wrong password and an unknown email both return 401, “Email or password is incorrect”, to avoid identifying registered emails through login.
- **Limits.** Five failed logins for the same email and network address block that pair for the rest of a 15-minute window. Twenty failures block the address across all emails. One address can create three accounts per hour. These counters live in memory in [backend/src/auth/limiter.ts](backend/src/auth/limiter.ts). The ten-report limit per resident uses the last hour of saved reports in the SQLite database.

- **Fake accounts.** An account younger than 24 hours cannot add “Me too” or mark someone else’s repair as still broken (403). Authors can always reopen their own report.
- **Photos.** Each upload accepts one JPEG, PNG or WebP up to 3 MB. The server checks the magic bytes and file structure without decoding the pixels. Before saving a new report or repair photo, it removes EXIF (which can include GPS coordinates and the owner's name), XMP, JPEG comments and PNG text and time chunks. It saves only the cleaned bytes under a random filename with the detected extension. The API shares a pending photo link only with the author and staff. Direct links enforce the same permissions. Images use `nosniff` and `private, no-store`. A repeat repair without a new photo clears the previous repair image. The status history stays available.
- **Public reports.** Responses include a count and, for signed-in viewers, `isMine` and `supportedByMe`. They omit author and supporter IDs. History includes status, time and public note. Only staff see the name of the person who made a status change. Locations, text and photos are public. Avoid personal details and identifying images.

## Accessibility

Use **Tab** to reveal **Skip to content**. On the home page, **Skip map to recent reports** reaches the text list. On the report form, **Neighborhood** places a pin without a mouse. Controls have visible focus, text labels and error announcements. Status labels accompany colors, and toggle buttons expose their pressed state. City status includes a screen-reader table for the category bars. Layouts adapt to smaller windows and zoom, and reduced-motion settings limit animation. Try the keyboard and 200% zoom exercise in the [demo script](docs/DEMO_SCRIPT.md).

See the [accessibility audit](docs/ACCESSIBILITY.md) for measured results and steps to repeat the checks.

## Known limitations

- Use one Express process for the demo. better-sqlite3 runs each query to the end before the next line, so a check such as the hourly count and the insert after it cannot be interrupted within that process.
- Restarting Express clears sessions and login and registration counters. Saved reports and the hourly report limit survive.
- A change that writes several rows (for example a status update with its history entry and notifications) runs as separate statements. If the server stopped halfway, part of it could be saved.
- Tabs share the session cookie. After switching accounts elsewhere, reload an open tab to see the current user.
- Removing EXIF also removes the camera orientation tag. Some phone photos may appear sideways or upside down.
- The map needs WebGL and network access to OpenFreeMap. The Inter font also loads online. With the local server running, the list and neighborhood selector still work if the map is unavailable.

## Project structure

The tree shows the main files. Each CSS Module sits beside the component or page that uses it.

```text
cityfix/
├── package.json                  Root commands
├── README.md                     Setup and API reference
├── docs/                         Code tour, architecture, demo and audits
├── backend/
│   ├── package.json              Server commands and dependencies
│   ├── .env.example              Optional local settings
│   ├── tsconfig.json             Server compiler options
│   ├── data/                     Sample data, demo photos and the .db files
│   ├── scripts/                  seed.ts and resetDemo.ts
│   ├── uploads/                  Cleaned photo files
│   ├── test/                     API tests, database helpers and photo tests
│   └── src/
│       ├── index.ts              Start listening
│       ├── app.ts                Set up Express and routes
│       ├── types.ts              Table rows, request and seed types
│       ├── auth/                 Passwords, sessions, roles and rate limits
│       ├── database/             SQLite schema and shared queries
│       ├── reports/              Public fields, statistics and neighborhoods
│       ├── validation/           Input checks and language filters
│       ├── notifications/        Build and trim inboxes
│       ├── uploads/              Check photos and strip metadata
│       └── routes/               HTTP endpoints grouped by feature
└── frontend/
    ├── package.json              Client commands and dependencies
    ├── index.html                Restore display settings before React starts
    ├── .oxlintrc.json            Lint rules
    ├── tsconfig.json             App and Vite project references
    ├── vite.config.ts            React, proxy, port and test settings
    └── src/
        ├── main.tsx              Mount the router and providers
        ├── App.tsx               Routes and skip link
        ├── types.ts              Public API shapes
        ├── api.ts                Fetch requests and error handling
        ├── useFetch.ts           Loading, data and error state
        ├── index.css             Themes, shared controls and map styles
        ├── auth/                 Session context, provider and page guard
        ├── i18n/                 Languages and Bosnian translations
        ├── map/                  Map setup, camera, markers and layers
        ├── pages/                Screens, local styles and page tests
        ├── test/                 Vitest setup and sample reports
        └── components/
            ├── ReportCard.tsx          One report in a list
            ├── ReportCard.module.css   Styles for that card
            └── admin/                  Photo review and report queue
```

## Course project

Social responsibility web application for Sarajevo.

Team: Meriç Araç, Yunus Yedek and Atacan Acar.

### Community demo

Open [/community](http://127.0.0.1:5180/community). The four pins marked Demo
are fictional examples. They are not verified accessibility information.

1. As staff, publish a volunteer event for today's Sarajevo date. Include
   the time in the meeting description and place a pin. Participants can
   open that point in OpenStreetMap. Staff can also add accessible facilities.
2. In a separate resident session, join or leave the event. Filter the
   accessibility map and select a pin or list item. Each resident can
   replace their own working/out-of-service observation. Counts show the
   latest response per resident, without an expiry. Names are private.
3. Refresh the staff page. Record the actual outcomes on or after the event
   date. Confirm the figures before submitting. Completion is final and
   closes registration. Refresh other tabs to see updated impact totals.

GET /api/civic returns public aggregates and the current user's own choices.
Staff POST to /api/civic/events, /api/civic/events/:id/finish and
/api/civic/places. Residents POST to /api/civic/events/:id/join and
/api/civic/places/:id. Running seed clears civic activity and custom pins.

### Accessibility impact and severity

In step 3 of any resident report, optionally select affected groups, access
barriers and one severity. These public observations appear in the review,
tracking page and staff queue. Medium, high and critical severity add 5, 15 and 25 priority points respectively. Blocked access and fall risk each add 10 points.
Use the description to explain how particular groups are affected, without
including personal details.

POST /api/reports accepts the same optional strings for JSON and photo forms.

- `affectedGroups` accepts comma-separated disabled, older, children, strollers, other.
- `accessEffects` accepts comma-separated blocked, detour, fall, visibility, assistance.
- `severity` accepts low, medium, high or critical.

The API uses comma-separated text for these choices. The database stores one row per choice in `reportAffectedGroups` and `reportAccessEffects`.

Existing reports remain unchanged. Missing values are omitted from responses.
