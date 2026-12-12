# CityFix

CityFix helps Sarajevo residents work toward a cleaner, safer and more accessible city. A resident can mark a broken ramp, overflowing bin, pothole or faulty streetlight on a map, add a photo and follow the repair with a tracking code. Neighbors can support the same report, staff can post updates, and everyone can see what has been fixed.

[Live demo script](docs/DEMO_SCRIPT.md) · [Code tour](docs/CODE_TOUR.md) · [Oral exam study guide](docs/STUDY_GUIDE.md) · [Project specification](SPEC.md)

## What you can do

- **Explore** the Sarajevo map and Recent reports together. Select Roads, Garbage, Streetlights or Accessibility to filter both. Select the same category again to clear it. Click a count bubble to zoom in, or choose **Show on map** on a card to open its pin. The home statistics stay citywide.
- **Report a problem** as a resident. Drop or drag a pin, use your location or choose a neighborhood. Add a title, description and optional photo.
- **Avoid duplicates** by checking open and in-progress reports of the same category within 150 m. Press **Me too** to support another resident’s report, or press again to withdraw support.
- **Track a repair** publicly by code. Read the status history and compare before and after photos. Residents can also open **My reports** by selecting their name.
- **Manage the queue** as staff. Filter by status or category, change a status, leave a public note, attach a repair photo or reopen a report.
- **Get notified** with the bell: when staff change the status of a report you made or supported, a notification appears. Opening the panel marks them as read.
- **Say it is still broken** on a fixed report. If its author says so, or two residents do, the report reopens and everyone involved is notified.
- **Switch language** between English and Bosnian (EN | BS in the top bar). The choice is remembered; Bosnian browsers start in Bosnian.
- **Check City status** for totals, recent fixes, average repair time, category and neighborhood breakdowns, and the five most supported unfinished reports.

### Night map — design reference

![CityFix design reference showing the Sarajevo night map and recent reports](docs/design/codex-D-night-dashboard.png)

## Run locally

Use **Node.js 22.12+**, npm and **PostgreSQL 17**. Start PostgreSQL and make sure your database user can create databases. Run these first-time setup commands from the project root. **Skip the copy command if you already have `server/.env`.**

```sh
npm run install:all
createdb cityfix
createdb cityfix_test
cp server/.env.example server/.env
```

If you already have `server/.env`, keep it and add the two database settings from `server/.env.example`. Replace `USER` with your PostgreSQL username in both URLs. Use `DATABASE_URL=postgresql://USER@localhost:5432/cityfix` for the app and `TEST_DATABASE_URL=postgresql://USER@localhost:5432/cityfix_test` for the tests. **The tests empty the test database before each case.**

Apply the migrations to both databases, then seed the app and start it with ports 4000 and 5180 free. **Seeding replaces all CityFix data in the app database**, including any accounts and reports you added. It leaves existing uploads in place. Stop the server before reseeding.

```sh
(cd server && npx prisma migrate deploy)
npm run db:test
npm run seed
npm run dev
```

Open [http://localhost:5180](http://localhost:5180). Vite requires that exact port and forwards `/api` and `/uploads` to Express at `http://localhost:4000`. The example environment sets `PORT=4000` and `NODE_ENV=development`. Check [the health endpoint](http://localhost:4000/api/health) for `{"ok":true}`. On later runs, use `npm run dev` to keep your data.

### Demo accounts

The seed creates these **demo-only** accounts and 16 sample reports. It also creates 51 residents who count toward support totals and cannot sign in. The passwords below are public. Use them only for the local course demo.

| Person | Portal | Email | Password |
| --- | --- | --- | --- |
| Lejla Hadžić | Staff · `/admin/signin` | `admin@cityfix.ba` | `Admin2026!` |
| Amra Kovačević | Resident · `/signin` | `amra@example.com` | `Resident2026!` |
| Emir Delić | Resident · `/signin` | `emir@example.com` | `Resident2026!` |

For any installation other than the class demo, put your own staff password in `server/.env` as `CITYFIX_ADMIN_PASSWORD=…` before `npm run seed` or `npm run demo:reset`; the seed then ignores the public one above. `.env` is git-ignored.

Try **Track** with `CF-K3SZ62` to see a seeded report without signing in.

### Production-like run

After setup, stop the development servers and run this from the root.

```sh
npm run build && npm start
```

Open [http://localhost:4000](http://localhost:4000). Express now serves the built client, API and photos together. Rebuild after changing client code. This command keeps your environment settings. Use the example development setting for the local HTTP demo. Setting `NODE_ENV=production` enables secure cookies for HTTPS.

### All root scripts

| Command | What it does |
| --- | --- |
| `npm run install:all` | Installs dependencies in the root, server and client packages. |
| `npm run seed` | Rebuilds the demo database, hashes passwords and shifts dates so the newest report is about an hour old. |
| `npm run demo:reset` | Runs the seed and also deletes uploaded photos: the clean start for a demo. Stop the server first; the command refuses to run while it is listening. |
| `npm run dev` | Runs the TypeScript server in watch mode and Vite together using concurrently. |
| `npm run db:test` | Applies pending Prisma migrations to the test database. Run it before the first test and after migration changes. |
| `npm test` | Runs server tests serially with the test database and temporary uploads, then the React tests. |
| `npm run typecheck` | Checks the server, scripts and tests with TypeScript. |
| `npm run lint` | Checks the server with TypeScript and the client with ESLint. |
| `npm run build` | Builds the client into `client/dist/` with Vite. |
| `npm start` | Starts Express, which also serves the client if the build exists. |

## Technology choices

| Tool | Why it fits CityFix |
| --- | --- |
| Plain JavaScript and ES modules | Both packages use the same language and small, importable functions. |
| React 18 and React Router 6 | Components share cards and forms. URLs such as `/track/CF-K3SZ62` open a specific report directly. |
| Vite 5 and concurrently | Vite provides the development server, proxy and build. One root command runs both development processes. |
| Tailwind CSS 3, PostCSS and Autoprefixer | Shared colors and responsive utilities keep pages consistent. PostCSS runs Tailwind and adds browser prefixes through Autoprefixer. |
| MapLibre GL JS 6 and OpenFreeMap | MapLibre draws the night map, 3D buildings and report clusters. OpenFreeMap provides a free dark style and vector tiles without an API key. The map credits OpenFreeMap, OpenMapTiles and OpenStreetMap. |
| Node.js 22+ and Express 4 | Node supplies file and password tools. Express connects routes to shared checks for sessions, roles and errors. |
| dotenv and cookie-parser | Load local settings from `.env` and read the browser’s session cookie. |
| Multer | Processes multipart forms and limits upload size and file count. |
| JSON files and a promise queue | A small demo can run without a separate database service. The queue keeps writes in order within one process. |
| node:test, node:assert/strict and Supertest | Run tests, check results and send HTTP requests to a fresh Express app. |
| ESLint 9 | Checks both packages and applies React and Hooks rules in the client. |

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
| GET | `/api/admin/summary` | Admin | 200 `{counts:{byStatus, byCategory}, users:{residents, admins}}` |
| GET | `/api/admin/reports` | Admin | Optional `status` and `category` query filters → 200 `{reports}` in queue order |
| PATCH | `/api/admin/reports/:code` | Admin | `status, note` and optional file `afterPhoto` only when moving to `fixed` → 200 `{report}` |
| GET | `/api/notifications` | Signed in | 200 `{notifications, unread}`: own, newest first, max 20 |
| POST | `/api/notifications/read` | Signed in | Mark all own notifications read → 200 `{unread:0}` |
| POST | `/api/reports/:code/still-broken` | Resident | Only on `fixed` reports → 200 `{report}`; author or 2 residents reopen it |
| GET | `/api/status` | Public | 200 `{totals, fixedLast30Days, avgDaysToFix, byNeighborhood, byCategory, topOpen}` |
| GET | `/uploads/<filename>` | Public | 200 image at the URL returned in `photo` or `afterPhoto` |

- Categories are `roads`, `garbage`, `streetlights` and `accessibility`. Titles take 5–80 characters and descriptions 10–1000 after trimming. JSON coordinates must be numbers within latitude 43.82–43.88 and longitude 18.30–18.45. The nearest of ten centers determines the neighborhood.
- Codes start with `CF-` followed by six uppercase letters or digits. An unknown code returns 404 with “No report with this tracking code”.
- The queue sorts `open`, `in_progress`, then `fixed`. Within a status, higher support comes first, then older reports. Any change to a different status needs a public note of 3–200 trimmed characters.
- Report list stats include `total`, `open`, `inProgress`, `fixed` and `avgDaysToFix`. With no timed fixes the list returns 0 for the average, while City status returns `null`. The admin summary uses `in_progress` in `counts.byStatus`.

## Security and privacy

- **Passwords.** The server derives a hash using Node’s scrypt and a fresh random salt per account. It uses `timingSafeEqual` to compare keys. The runtime database stores the salt and hash. User responses contain only `id`, `name`, `email`, `role` and the sign-up date.
- **Sessions.** The browser gets a random 32-byte ID in an eight-hour `HttpOnly`, `SameSite=Lax` cookie. Page scripts cannot read that cookie. The server holds the session in memory and checks the current user and role on protected requests.
- **Portals.** Registration creates residents only. Login checks the requested portal against the stored role. A mismatch returns 403, “This account cannot sign in here”. A wrong password and an unknown email both return 401, “Email or password is incorrect”, to avoid identifying registered emails through login.
- **Limits.** Five failed logins for one email *from one network address* block that pair with 429 for the rest of the 15-minute window; counting by email alone would let anyone lock a resident out by typing wrong passwords. Twenty failures from one address block it for every email. One address can create three accounts per hour. Each resident can create up to ten reports per rolling hour across sessions. The counters live in memory (`server/src/limiter.js`), which is enough for one server.
- **Fake accounts.** An account younger than 24 hours cannot add “Me too” or mark someone else’s repair as still broken (403). Authors can always reopen their own report.
- **Photos.** Each upload accepts one JPEG, PNG or WebP up to 3 MB. The server checks the magic bytes and file structure without decoding the pixels. Before saving a new report or repair photo, it removes EXIF (which can include GPS coordinates and the owner's name), XMP, JPEG comments and PNG text and time chunks. It saves only the cleaned bytes under a random filename with the detected extension. Files are public and served with `nosniff` and a one-year immutable cache.
- **Public reports.** Responses include a count and, for signed-in viewers, `isMine` and `supportedByMe`. They omit author and supporter IDs. History includes status, time and public note. The database also records who made each change; only staff see that name, residents and visitors do not. Locations, text and photos are public. Avoid personal details and identifying images.

## Accessibility

Use **Tab** to reveal **Skip to content**. On the home page, **Skip map to recent reports** reaches the text list. On the report form, **Neighborhood** places a pin without a mouse. Controls have visible focus, text labels and error announcements. Status labels accompany colors, and toggle buttons expose their pressed state. City status includes a screen-reader table for the category bars. Layouts adapt to smaller windows and zoom, and reduced-motion settings limit animation. Try the keyboard and 200% zoom exercise in the [demo script](docs/DEMO_SCRIPT.md).

Measured results: Lighthouse accessibility **100/100** on every public page and **0 axe-core violations** (WCAG 2.2 AA) on 8 pages and 22 newer screens (slider, heatmap, photo review…) in English and Bosnian, including signed-in and admin screens. Re-measured after the last UI changes. Method, fixes and how to repeat it: [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md).

## Known limitations

- A single JSON file is read and rewritten for changes. The write queue coordinates one Node process only. Use a single server for the demo.
- A restart ends all in-memory sessions and resets login counters.
- Removing EXIF also removes the camera's orientation tag. Browsers show the stored pixels as they are, so some phone photos may appear sideways or upside down.
- The map needs WebGL and network access to OpenFreeMap. The Inter web font also loads online. With the local server running, the report list and neighborhood selector still work if the map is unavailable.

## Project structure

```text
cityfix/
├── package.json                       Root commands and concurrently
├── SPEC.md                            Requirements by phase
├── CLAUDE.md                          Project notes and known issues
├── README.md                          Setup and API reference
├── docs/
│   ├── DEMO_SCRIPT.md                 Timed presentation and backup plan
│   ├── CODE_TOUR.md                   Reading order through the code for the team
│   ├── SOURCES.md                     Checked figures for the presentation
│   ├── STUDY_GUIDE.md                 Oral exam questions and code references
│   └── design/codex-D-night-dashboard.png  Design reference
├── server/
│   ├── package.json                   Server dependencies and commands
│   ├── eslint.config.js               Node lint rules
│   ├── .env.example                   Default port and environment
│   ├── data/seed.json                 Demo users and report histories
│   ├── data/db.json                   Generated runtime database
│   ├── scripts/seed.js                Hash demo passwords and shift dates
│   ├── uploads/                       Uploaded photos
│   ├── test/*.test.js                 API integration and metadata tests
│   └── src/
│       ├── index.js                   Load environment and start listening
│       ├── app.js                     Build Express app and serve static files
│       ├── auth.js                    Passwords, sessions and role checks
│       ├── store.js                   JSON reads and queued writes
│       ├── validation.js              Account, report and location rules
│       ├── neighborhoods.js           Centers, distances and nearest center
│       ├── publicReport.js            Fields safe to send to viewers
│       ├── reportStats.js             Status counts and average repair days
│       ├── uploads.js                 File limits, signatures and cleanup
│       └── routes/
│           ├── auth.js                Registration, login, session and logout
│           ├── reports.js             Lists, creation, tracking and support
│           ├── admin.js               Summary, queue and status changes
│           └── status.js              Public city statistics
└── client/
    ├── package.json                   Client dependencies and commands
    ├── index.html                     Root element and Inter font
    ├── vite.config.js                 React plugin, port and proxy
    ├── tailwind.config.js             Theme and source paths
    ├── postcss.config.js              Tailwind and Autoprefixer plugins
    ├── eslint.config.js               Browser, React and Hooks rules
    ├── dist/                          Generated browser build
    └── src/
        ├── main.jsx                   Mount router, auth provider and app
        ├── App.jsx                    Page routes and skip link
        ├── api.js                     Fetch, JSON and file requests
        ├── index.css                  Shared styles, map and focus rules
        ├── categories.js              Category names, colors and icons
        ├── neighborhoods.js           Pin choices and city bounds
        ├── relativeTime.js            Short ages for reports
        ├── map/
        │   ├── BaseMap.jsx            Map setup, motion and fallback
        │   ├── nightStyle.js          Street colors and building heights
        │   ├── clusters.js            Report bubbles and visible pins
        │   └── pins.js                Category buttons and report popups
        ├── auth/
        │   ├── AuthContext.jsx        Shared user and session state
        │   └── RequireAuth.jsx        Page access by role
        ├── pages/
        │   ├── HomePage.jsx           Map, filters and Recent reports
        │   ├── SignInPage.jsx         Resident sign-in and shared auth form
        │   ├── RegisterPage.jsx       Resident registration
        │   ├── AdminSignInPage.jsx    Staff portal
        │   ├── AdminDashboardPage.jsx Summary and report queue
        │   ├── AccountPage.jsx        My reports
        │   ├── ReportPage.jsx         Report form and submission
        │   ├── TrackPage.jsx          Code lookup, photos and timeline
        │   ├── StatusPage.jsx         City totals, charts and tables
        │   └── NotFoundPage.jsx       Unknown page and link home
        └── components/
            ├── NavBar.jsx             Navigation and sign-out
            ├── Button.jsx             Primary form button
            ├── Field.jsx              Labeled input and help text
            ├── CategoryChip.jsx       Category button and icon
            ├── StatusChip.jsx         Status labels and colors
            ├── StatsStrip.jsx         Home statistics
            ├── CityMap.jsx            Home and tracking maps
            ├── LocationPicker.jsx     Pin, GPS and neighborhood selection
            ├── NearbyReports.jsx      Possible duplicates
            ├── MeTooButton.jsx        Add or remove support
            ├── ReportCard.jsx         Linked report summary
            ├── ReportDetails.jsx      Title and description counters
            ├── PhotoInput.jsx         File check, preview and removal
            ├── ReportSuccess.jsx      Tracking code and copy action
            └── admin/
                ├── ReportQueue.jsx    Filters and save handling
                ├── AdminReportRow.jsx Queue entry and focus after updates
                └── StatusUpdatePanel.jsx  New status, note and after photo
```

## Course project

Social responsibility web application for Sarajevo.

`Team: <names>`
