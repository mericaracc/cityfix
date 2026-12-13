# CityFix

CityFix helps Sarajevo residents work toward a cleaner, safer and more accessible city. A resident can mark a broken ramp, overflowing bin, pothole or faulty streetlight on a map, add a photo and follow the repair with a tracking code. Neighbors can support the same report, staff can post updates, and everyone can see what has been fixed.

[Live demo script](docs/DEMO_SCRIPT.md) · [Code tour](docs/CODE_TOUR.md) · [Oral exam study guide](docs/STUDY_GUIDE.md) · [Project specification](SPEC.md)

## What you can do

- **Explore** the Sarajevo map and Recent reports together. Select Roads, Garbage, Streetlights or Accessibility to filter both. Select the same category again to clear it. Click a count bubble to zoom in, or choose **Show on map** on a card to open its pin. The home statistics stay citywide.
- **Report a problem** as a resident. Drop or drag a pin, use your location or choose a neighborhood. Add a title, description and optional photo.
- **Avoid duplicates** by checking open and in-progress reports of the same category within 150 m. Press **Me too** to support another resident’s report, or press again to withdraw support.
- **Track a repair** publicly by code. Read the status history and compare before and after photos. Residents can also open **My reports** by selecting their name.
- **Manage the queue** as staff. Review resident photos, filter by status or category, change a status, leave a public note, attach a repair photo or reopen a report.
- **Get notified** when staff update a report you made or supported. Open the bell to mark all notifications as read.
- **Say it is still broken** on a fixed report. If its author says so, or two residents do, the report reopens. Staff and other people following the report get a notification.
- **Switch language** between English and Bosnian (EN | BS in the top bar). The browser remembers your choice.
- **Check City status** for totals, recent fixes, average repair time, category and neighborhood breakdowns, and the five most supported unfinished reports.

### Night map — design reference

![CityFix home page in the dark theme: a 3D night map of central Sarajevo with category pins, and the list of recent reports](docs/screenshots/home-dark.png)

| Light theme | Phone |
|---|---|
| ![CityFix home page in the light theme with the light map and the same report pins](docs/screenshots/home-light.png) | ![CityFix home page on a phone: header, category buttons and the night map with pins](docs/screenshots/phone-dark.png) |

Screenshots of the running app with the demo data (`npm run seed`).

## Run locally

Use Node.js 22 (22.12 or later in the 22 series), npm and PostgreSQL 17. Run the shell commands from the project root.

### 1. Start PostgreSQL

On a Mac with Homebrew under `/opt/homebrew`, install PostgreSQL 17 once. Add its tools to your shell path and start the database if it is stopped.

```sh
brew install postgresql@17
export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"
pg_ctl -D /opt/homebrew/var/postgresql@17 start
```

You can also use an existing local PostgreSQL server. Start it as usual. Use a PostgreSQL account that can create databases.

### 2. Create two databases and set the URLs

```sh
createdb cityfix
createdb cityfix_test
cp -n server/.env.example server/.env
```

The copy keeps an existing `server/.env`. Open it and set both URLs. Replace `USER` with your PostgreSQL username. Adjust the host, port and password if your server needs them.

```dotenv
DATABASE_URL=postgresql://USER@localhost:5432/cityfix
TEST_DATABASE_URL=postgresql://USER@localhost:5432/cityfix_test
```

**Keep the databases separate.** Tests erase and refill tables in `cityfix_test`. The app uses `cityfix`. Keep `PORT=4000` and `NODE_ENV=development` for the local demo.

### 3. Install, migrate and seed

`npm run install:all` runs `npm install` in the root, server and client packages. The server’s `postinstall` script runs `prisma generate` to create Prisma Client. Then apply the migrations to each database.

```sh
npm run install:all
(cd server && npx prisma migrate deploy)
npm run db:test
```

**Seeding replaces all CityFix rows in the app database.** It restores the sample photos and leaves other uploaded files on disk. Stop Express before reseeding.

```sh
npm run seed
npm run dev
```

Open [http://localhost:5180](http://localhost:5180). Keep ports 5180 and 4000 free before starting. Vite forwards `/api` and `/uploads` to Express on port 4000. The [health endpoint](http://localhost:4000/api/health) should return `{"ok":true}`.

On later runs, start PostgreSQL if needed and use `npm run dev` to keep your data.

### Demo accounts

The seed creates these **demo-only** accounts and 16 sample reports. It also creates 51 residents who count toward support totals and cannot sign in. The passwords below are public. Use them only for the local course demo.

| Person | Portal | Email | Password |
| --- | --- | --- | --- |
| Lejla Hadžić | Staff · `/admin/signin` | `admin@cityfix.ba` | `Admin2026!` |
| Amra Kovačević | Resident · `/signin` | `amra@example.com` | `Resident2026!` |
| Emir Delić | Resident · `/signin` | `emir@example.com` | `Resident2026!` |

For any installation other than the class demo, put your own staff password in `server/.env` as `CITYFIX_ADMIN_PASSWORD=…` before `npm run seed` or `npm run demo:reset`. The seed then uses your password. `server/.env` is git-ignored.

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
| `npm run install:all` | Install all three packages and generate Prisma Client. |
| `npm run db:test` | Apply migrations to the test database before the first test and after schema migrations. |
| `npm run seed` | Replace app data with the demo rows. Hash the passwords and shift the newest report to one hour ago. |
| `npm run demo:reset` | Reseed and remove uploads except the sample photos. Stop Express first. The command refuses to run if the API port is busy. |
| `npm run dev` | Run `tsx watch` for Express and start Vite alongside it. |
| `npm test` | Run server test files one at a time against `cityfix_test`, then run the React tests with Vitest. |
| `npm run typecheck` | Run `tsc --noEmit` on the server, scripts, tests and Prisma config. |
| `npm run lint` | Run `tsc --noEmit` on the server, then `oxlint` on the client. |
| `npm run build` | Run `tsc -b` to check the client, then `vite build` to write `client/dist/`. |
| `npm start` | Run Express with `tsx`. It serves the built client if present. |

## Technology choices

| Tool | Job in CityFix |
| --- | --- |
| TypeScript 7 | Describes reports, users and API results in both packages. |
| Node.js, Express 4 and tsx | Run the TypeScript API. Express matches routes and checks sessions and roles. Node provides scrypt for passwords. |
| Prisma 7, PrismaPg and PostgreSQL 17 | Prisma generates typed queries from the schema. The adapter connects to PostgreSQL, which stores the rows and enforces keys. |
| React 19 and React Router 7 (`react-router`) | Render components and open pages by URL, including direct links to reports. |
| Vite 8 and concurrently | Vite serves and builds the client. Concurrently starts both development processes. |
| Global CSS and CSS Modules | [client/src/index.css](client/src/index.css) sets themes and shared rules. Components use local classes such as [ReportCard.module.css](client/src/components/ReportCard.module.css). |
| MapLibre GL JS 6 and OpenFreeMap | Draw the night map, 3D buildings, clusters and heatmap. The map credits OpenFreeMap, OpenMapTiles and OpenStreetMap. |
| dotenv, cookie-parser and Multer | Load server settings, read cookies and accept photo uploads. |
| Node test runner, strict assertions and Supertest | Send requests to the Express app and check responses against a real test database. |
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
| GET | `/api/admin/summary` | Admin | 200 `{counts:{byStatus, byCategory}, photosToReview, users:{residents, admins}}` |
| GET | `/api/admin/reports` | Admin | Optional `status` and `category` query filters → 200 `{reports}` in queue order |
| PATCH | `/api/admin/reports/:code` | Admin | `status, note` and optional file `afterPhoto` only when moving to `fixed` → 200 `{report}` |
| PATCH | `/api/admin/reports/:code/photo` | Admin | `action` of `approve` or `remove` for a pending photo → 200 `{report}` |
| GET | `/api/notifications` | Signed in | 200 `{notifications, unread}`: own, newest first, max 20 |
| POST | `/api/notifications/read` | Signed in | Mark all own notifications read → 200 `{unread:0}` |
| POST | `/api/reports/:code/still-broken` | Resident | Only on `fixed` reports → 200 `{report}`. The author or two residents can reopen it. |
| GET | `/api/status` | Public | 200 `{totals, fixedLast30Days, avgDaysToFix, byNeighborhood, byCategory, topOpen}` |
| GET | `/uploads/<filename>` | Public | 200 image at the URL returned in `photo` or `afterPhoto` |

- Categories are `roads`, `garbage`, `streetlights` and `accessibility`. Titles take 5–80 characters and descriptions 10–1000 after trimming. JSON coordinates must be numbers within latitude 43.82–43.88 and longitude 18.30–18.45. The nearest of 35 centers determines the neighborhood.
- Codes start with `CF-` followed by six uppercase letters or digits. An unknown code returns 404 with “No report with this tracking code”.
- The queue sorts `open`, `in_progress`, then `fixed`. Within a status, higher support comes first, then older reports. Any change to a different status needs a public note of 3–200 trimmed characters.
- Report list stats include `total`, `open`, `inProgress`, `fixed` and `avgDaysToFix`. With no timed fixes the list returns 0 for the average, while City status returns `null`. The admin summary uses `in_progress` in `counts.byStatus`.

## Security and privacy

- **Passwords.** The server derives a hash using Node’s scrypt and a fresh random salt per account. It uses `timingSafeEqual` to compare keys. The runtime database stores the salt and hash. User responses contain only `id`, `name`, `email`, `role` and the sign-up date.
- **Sessions.** The browser gets a random 32-byte ID in an eight-hour `HttpOnly`, `SameSite=Lax` cookie. Page scripts cannot read that cookie. The server holds the session in memory and checks the current user and role on protected requests.
- **Portals.** Registration creates residents only. Login checks the requested portal against the stored role. A mismatch returns 403, “This account cannot sign in here”. A wrong password and an unknown email both return 401, “Email or password is incorrect”, to avoid identifying registered emails through login.
- **Limits.** Five failed logins for the same email and network address block that pair for the rest of a 15-minute window. Twenty failures block the address across all emails. One address can create three accounts per hour. These counters live in memory in [server/src/limiter.ts](server/src/limiter.ts). The ten-report limit per resident uses the last hour of saved reports in PostgreSQL.

- **Fake accounts.** An account younger than 24 hours cannot add “Me too” or mark someone else’s repair as still broken (403). Authors can always reopen their own report.
- **Photos.** Each upload accepts one JPEG, PNG or WebP up to 3 MB. The server checks the magic bytes and file structure without decoding the pixels. Before saving a new report or repair photo, it removes EXIF (which can include GPS coordinates and the owner's name), XMP, JPEG comments and PNG text and time chunks. It saves only the cleaned bytes under a random filename with the detected extension. The API shares a pending photo link only with the author and staff. Anyone with the URL can request the file. Express serves photos with `nosniff` and a one-year immutable cache.
- **Public reports.** Responses include a count and, for signed-in viewers, `isMine` and `supportedByMe`. They omit author and supporter IDs. History includes status, time and public note. Only staff see the name of the person who made a status change. Locations, text and photos are public. Avoid personal details and identifying images.

## Accessibility

Use **Tab** to reveal **Skip to content**. On the home page, **Skip map to recent reports** reaches the text list. On the report form, **Neighborhood** places a pin without a mouse. Controls have visible focus, text labels and error announcements. Status labels accompany colors, and toggle buttons expose their pressed state. City status includes a screen-reader table for the category bars. Layouts adapt to smaller windows and zoom, and reduced-motion settings limit animation. Try the keyboard and 200% zoom exercise in the [demo script](docs/DEMO_SCRIPT.md).

See the [accessibility audit](docs/ACCESSIBILITY.md) for measured results and steps to repeat the checks.

## Known limitations

- Use one Express process for the demo. Its write queue keeps checks such as the hourly count and the next insert in order within that process.
- Restarting Express clears sessions and login and registration counters. Saved reports and the hourly report limit survive.
- Tabs share the session cookie. After switching accounts elsewhere, reload an open tab to see the current user.
- Removing EXIF also removes the camera orientation tag. Some phone photos may appear sideways or upside down.
- The map needs WebGL and network access to OpenFreeMap. The Inter font also loads online. With the local server running, the list and neighborhood selector still work if the map is unavailable.

## Project structure

The tree shows the main files. Each CSS Module sits beside the component or page that uses it.

```text
cityfix/
├── package.json                  Root commands
├── SPEC.md                       Requirements by phase
├── CLAUDE.md                     Project notes
├── README.md                     Setup and API reference
├── docs/                         Code tour, study guide, demo and audits
├── server/
│   ├── package.json              Server commands and dependencies
│   ├── .env.example              Local settings and database URLs
│   ├── tsconfig.json             Server compiler options
│   ├── prisma.config.ts          Schema, migrations and database URL
│   ├── prisma/
│   │   ├── schema.prisma         Models, relations and constraints
│   │   └── migrations/           SQL changes in order
│   ├── data/                     Sample data and demo photos
│   ├── scripts/                  seed.ts and resetDemo.ts
│   ├── uploads/                  Cleaned photo files
│   ├── test/                     API tests, database helpers and photo tests
│   └── src/
│       ├── index.ts              Start listening
│       ├── app.ts                Set up Express and routes
│       ├── databaseUrl.ts        Select the app or test database
│       ├── db.ts                 Prisma Client and the PostgreSQL adapter
│       ├── store.ts              Queries and transactions
│       ├── types.ts              Request, report and seed types
│       ├── auth.ts               Passwords, sessions and roles
│       ├── validation.ts         Check incoming values
│       ├── publicReport.ts       Choose fields for each viewer
│       ├── notifications.ts      Build and trim inboxes
│       ├── uploads.ts            Check and save photos
│       └── routes/               Auth, reports, admin, notifications and status
└── client/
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

`Team: <names>`
