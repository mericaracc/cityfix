# CityFix Study Guide

For the oral exam. Every team member should be able to explain every section. File paths are
relative to the project root. When in doubt, open the file: the comments explain the *why*.

---

## 1. The big picture in 6 sentences

1. CityFix is a React single-page app (`client/`) plus an Express REST API (`server/`) that lets
   residents of Sarajevo report city problems (optionally with a pin on a map), get a tracking
   code, and follow the fix in public.
2. The React app never talks to the server directly from components: every request goes through
   `client/src/api.js`, which calls `fetch('/api/...')` and adds the sign-in token when there is one.
3. In development Vite runs the client on port 5180 and proxies `/api` and `/uploads` to Express on
   port 4000; in production Express serves the built client itself.
4. Express routes validate input (`validation.js`), then read or change data through `store.js`,
   which keeps issues in `server/data/db.json` and accounts in `server/data/users.json`, and
   serialises writes with a promise queue.
5. There are two portals: the **public portal** for residents (`PublicLayout`) and the **staff
   portal** under `/staff` (`StaffLayout`). Staff sign in with their own account; reporting never
   needs an account.
6. Accessibility is part of the social message, so the UI uses semantic HTML, labelled forms with
   announced errors, focus management, high-contrast and larger-text modes, and never shows status
   by colour alone.

---

## 2. Request lifecycles

### 2.1 Submitting a report with a photo

1. **Form state** (`pages/ReportPage.jsx`): each field is a *controlled input*; its value lives in
   the `values` state object and `onChange` calls `updateField`. The photo `File` object is kept in
   separate `photo` state (set by `components/PhotoField.jsx`, which also shows a preview via
   `URL.createObjectURL`).
2. **Client validation** (`client/src/validation.js`): `handleSubmit` calls
   `event.preventDefault()` (no full page reload), then `validateReport(values, location, photo)`. It returns
   an object `{ field: message }`. If it is not empty, `setErrors` stores it, the `ErrorSummary`
   appears, and a `useEffect` on `[errors]` moves focus to the summary. Nothing is sent.
3. **Building the request** (`ReportPage.jsx` + `api.js`): a `FormData` object is filled with the
   trimmed values, the photo and, if a pin was placed, `lat` and `lng` as two text fields (a
   `FormData` can only hold text or files). `createIssue(formData)` calls `request('/issues', { method:
   'POST', body: formData })`. No `Content-Type` header is set on purpose: the browser adds
   `multipart/form-data; boundary=...` itself. If the visitor is signed in, `request()` also adds
   `Authorization: Bearer <token>`.
4. **Proxy** (`client/vite.config.js`): the browser sends `POST /api/issues` to
   `localhost:5180`; Vite forwards it to `localhost:4000`. To the browser it is same-origin.
5. **Express middleware** (`server/src/app.js`): `cors()` adds headers, `express.json()` skips the
   body (it is not JSON), `attachUser` sets `req.user` if a valid token was sent (otherwise it does
   nothing), and the request reaches `issuesRouter` mounted at `/api/issues`.
6. **multer** (`server/src/photos.js`): the route is `issuesRouter.post('/', uploadPhoto, async
   ...)`. `uploadPhoto` parses the multipart body: text fields go to `req.body`, the photo to
   `req.file` **in memory** (`memoryStorage`). `fileFilter` rejects types other than JPEG/PNG/WebP
   with a `ValidationError`; `limits.fileSize` (3 MB) makes multer throw a `MulterError`
   (`LIMIT_FILE_SIZE`). Both end up in the error handler as 400.
7. **Server validation** (`server/src/validation.js`): `parseIssueInput(req.body, req.user?.name)`
   trims every field, checks lengths, the category, the district id and the optional pin (4.12),
   and throws one `ValidationError` listing *all* invalid fields. An empty name becomes the signed-in
   user's name, or "Anonymous". Express 5 catches the thrown error and calls the error handler →
   `400 { error: 'Validation failed', details }`.
8. **Save the photo** (`photos.js` `savePhoto`): only now is the buffer written to
   `server/uploads/<randomUUID>.<ext>`; it returns the public URL `/uploads/<file>`.
9. **Store** (`server/src/store.js`): `updateIssues(change)` waits for previous writes, reads the
   array, the callback pushes a new issue (`randomUUID()` id, `createTrackingCode`, status `open`,
   one history entry "Reported", `userId` = the signed-in user's id or `null`), then writes the file
   (temp file + rename) and resolves with the new issue.
10. **Response**: `res.status(201).json(toPublicIssue(issue))`: the issue without `userId` (4.21).
11. **Back in the client**: `request()` parses the JSON; `response.ok` is true. `ReportPage` adds
    `{ id, trackingCode, title, createdAt }` to the "this browser" list with `useStoredState`
    (localStorage) and sets `createdIssue`. The component now renders `ReportSuccess`, which focuses
    its `h1` and shows the code in a `TrackingTicket` with a `CopyButton`.
12. **If the server rejects it**: `api.js` throws an `Error` with `status` and `details`; the
    `catch` in `handleSubmit` calls `setErrors(err.details)` so server messages appear next to the
    fields just like client ones. Other failures (server down) show an `ErrorMessage`.

### 2.2 Staff status change ("Start work" in the Needs action table)

1. Staff sign in at `/login` (4.18). `AuthContext` saves the token in `localStorage` under
   `cityfix.session` and keeps the user (with `role: 'staff'`) in React state.
2. `/staff` is wrapped in `RequireStaff` (`client/src/auth/RouteGuards.jsx`), which renders
   `StaffLayout` and `pages/StaffOverviewPage.jsx`. The page loads all issues oldest first and the
   stats with `useFetch`, then shows the unresolved ones in the **Needs action** table (10 rows).
3. Each row is `components/NeedsActionRow.jsx`. "Start work" calls
   `updateIssueStatus(id, { status: 'in_progress' })` → `PATCH /api/issues/:id/status` with a JSON
   body. `api.js` adds `Authorization: Bearer <token>`.
4. Server: `attachUser` turns the token into `req.user`; then
   `issuesRouter.patch('/:id/status', requireStaff, uploadAfterPhoto, handler)`. `requireStaff`
   answers 401 without a user and 403 for a resident; the handler never runs.
5. `parseStatusChange` checks the status is one of the four and the note is at most 200 characters
   (an empty note becomes "Status updated").
6. `updateIssues` sets `status`, `updatedAt` and pushes `{ status, note, by: req.user.name, at }`
   onto `history`. Response: 200 with the updated issue (through `toPublicIssue`).
7. Client: `onChanged` writes "… is now In progress." into a polite live region, moves focus to it
   (the clicked button may disappear) and reloads the table and the numbers.
8. "Mark fixed" first shows an optional after-photo field (focus moves to it); "Save as fixed" sends
   `multipart/form-data` with `status=resolved` and the file (4.15).
9. The public pages (`/issues/:id`, `/track`, `/my-reports`) show the new step in
   `StatusTimeline` on their next load, with "by Amra Hodžić".

### 2.3 Filters synced to the URL (`/issues` and `/staff/queue`)

1. `hooks/useIssueFilters.js` reads the filters (`q`, `district`, `category`, `status`, `sort`)
   from the URL with `useSearchParams()`; the URL is the single source of truth, not component
   state. Browse and the staff queue both use it.
2. `useFetch(() => getIssues(filters), [filterKey])` re-runs whenever the filters change
   (`filterKey` is `JSON.stringify(filters)`).
3. `components/IssueFilters.jsx`: dropdowns call `onChange({ ... })` immediately; the search text
   input is local state and applies only on submit, so the list does not reload on every keystroke.
   The map above the Browse list shows the same filtered reports; while new filters load it stays
   mounted with the old data (`useFetch` keeps `data`), so it is not rebuilt.
4. `updateFilters` copies the current params, sets or deletes keys, and calls
   `setSearchParams(next, { replace: true })`: the URL changes without adding a history entry per
   tweak.
5. `getIssues` in `api.js` builds `?category=...&status=...` with `URLSearchParams`, skipping
   empty values. The server's `parseListQuery` validates them and the route filters and sorts the
   array.
6. Benefits: bookmarkable and shareable URLs, the Back button works, the home page category
   cards link to `/report?category=…`, and the staff search box in the top bar simply navigates to
   `/staff/queue?q=…`.
7. The result count is in an `aria-live="polite"` paragraph so screen readers hear "3 reports
   found" after each change.

---

## 3. Every file

### Root
- `package.json`: root scripts. `dev` uses `concurrently` to run `server` and `client` dev
  scripts; `install:all`, `seed`, `lint`, `test`, `build`, `start` forward to the sub-projects with
  `npm --prefix`. `engines.node >= 22`.
- `SPEC.md`: the specification (domain, API, pages, accessibility rules, and the v5, v6 and v7
  sections for transparency, the clean look and accounts).
- `.github/workflows/ci.yml`: the CI workflow (see 4.17).
- `.gitignore`: ignores `node_modules`, `dist`, `.env`, `server/data/db.json`,
  `server/data/users.json` and uploaded photos.

### Server (`server/`)
- `package.json`: `"type": "module"` (ES modules: `import`/`export`). Scripts: `dev` (`node
  --watch` restarts on file changes), `start`, `seed`, `test` (`node --test "test/*.test.js"`).
- `eslint.config.js`: ESLint flat config for the server (recommended rules, Node globals). The `lint` script checks `src`, `scripts` and `test`.
- `.env.example`: template for `.env` (only `PORT=4000`). The real `.env` is git-ignored.
- `src/index.js`: entry point: `createApp().listen(PORT)`.
- `src/app.js`: builds the Express app and returns it *without* listening, so tests can use it
  with supertest. Defines the middleware order (see 4.7).
- `src/config.js`: loads `server/.env` with dotenv (absolute path, so it works from any folder),
  exports `PORT`, file paths and `MAX_PHOTO_BYTES`. `DB_FILE`, `USERS_FILE` and `UPLOADS_DIR` can
  be overridden by environment variables for tests.
- `src/constants.js`: allowed categories, statuses, sort options, the six `DISTRICTS` (`id` +
  `label`), `SARAJEVO_BOUNDS` and text length limits.
- `src/validation.js`: `ValidationError` class plus `parseIssueInput`, `parseCommentInput`,
  `parseStatusChange`, `parseListQuery`, `parseNearbyQuery`, `parseRegisterInput`,
  `parseLoginInput`. Each trims strings, collects *all* errors, throws once, and returns cleaned
  values.
- `src/store.js`: the only module that touches the data files. `readIssues` / `updateIssues`,
  `readUsers` / `updateUsers` (one shared promise queue), `resetToSeed` (writes the issue seed with
  dates shifted by `shiftSeedDates` so the newest event is two hours ago, and copies the users seed).
- `src/users.js`: `toPublicUser` (the user without `passwordHash` and `createdAt`) and
  `findUserById`.
- `src/auth/passwords.js`: `hashPassword` and `verifyPassword` with scrypt (4.19).
- `src/auth/sessions.js`: `createSession`, `getSession`, `deleteSession` on an in-memory `Map` (4.20).
- `src/middleware/auth.js`: `bearerToken`, `attachUser`, `requireUser`, `requireStaff` (4.21).
- `src/middleware/errorHandler.js`: `notFound` (JSON 404) and `errorHandler` (400 for
  validation and multer errors, the original 4xx for Express client errors such as bad JSON, 500
  otherwise with the stack logged only on the server).
- `src/stats.js`: pure functions `computeStats` and `computeDistrictStatus` (and helpers `median`,
  `resolvedAt`, `daysSince`); they get `now` as a parameter so tests can use a fixed date (4.23).
- `src/export.js`: `EXPORT_FIELDS`, `toExportRecord` and `toCsv` for the open data download (4.24).
- `src/geo.js`: `distanceInMetres(from, to)`, the haversine formula (see 4.13).
- `src/photos.js`: multer configuration (`uploadPhoto`, `uploadAfterPhoto`), `savePhoto`, `deletePhoto`.
- `src/trackingCode.js`: generates `CF-` + 6 random characters from A–Z0–9 with
  `crypto.randomInt`, repeating until the code is unused.
- `src/routes/issues.js`: all `/api/issues` endpoints (list, nearby, mine, track, get, create,
  upvote, comment, status, delete) and `toPublicIssue`. `/nearby`, `/mine` and `/track/:code` are
  declared before `/:id`.
- `src/routes/auth.js`: `/api/auth` register, login, me, logout.
- `src/routes/stats.js`: `GET /api/stats` and `GET /api/stats/districts`.
- `src/routes/export.js`: `GET /api/export.json` and `GET /api/export.csv`.
- `data/seed.json`: 18 demo issues (examples, not real reports) at real Sarajevo places, across all
  categories, statuses and the six districts; 15 have a map pin, 3 have none on purpose. Two belong
  to the demo resident Emir (they carry his `userId`).
- `data/users.seed.json`: the three demo accounts (two staff, one resident) with scrypt hashes, never
  plain passwords. The passwords are listed in the README only.
- `data/db.json`, `data/users.json`: the live data (git-ignored, created from the seed files).
- `scripts/seed.js`: calls `resetToSeed()`. Uses top-level `await` (allowed in ES modules).
- `uploads/.gitkeep`: keeps the empty folder in git.
- `test/helpers.js`: `setupTestServer()` creates a temp folder, sets `DB_FILE`, `USERS_FILE` and
  `UPLOADS_DIR` *before* importing the app (config is read once at import time), returns the app
  and helpers. `validIssue` is a valid body; it also holds the demo accounts for sign-in in tests.
- `test/*.test.js`: issues, nearby, geo, admin (staff actions), auth, stats and transparency
  (status page, dashboard numbers, CSV and export) tests, using `describe`/`it` from `node:test`,
  `assert/strict`, and `supertest` requests.

### Client (`client/`)
- `package.json`: React, React DOM, React Router, **leaflet and react-leaflet** (the only
  additions beyond the course stack); dev dependencies Vite, the React plugin,
  Tailwind, PostCSS, Autoprefixer, ESLint.
- `eslint.config.js`: ESLint flat config for the client: recommended rules, React and react-hooks plugins, browser globals; `react/prop-types` is off (plain JS).
- `index.html`: the single HTML page with `<div id="root">` and `lang="en"`; Vite injects the
  bundle.
- `vite.config.js`: React plugin, port 5180, proxy for `/api` and `/uploads` to :4000.
- `tailwind.config.js`: `content` globs (which files Tailwind scans for class names) and the v6
  design tokens: colours `paper`, `ink`, `muted`, `rule`, one accent `signal` (with `signal-dark`),
  and one system sans-serif font stack (4.6).
- `postcss.config.js`: runs Tailwind and Autoprefixer on the CSS.
- `public/favicon.svg`: tab icon.
- `src/main.jsx`: creates the React root, wraps `<App>` in `StrictMode`, `BrowserRouter` and
  `AuthProvider`.
- `src/App.jsx`: route table. Public routes are nested in `<PublicLayout />`; `/my-reports` is
  wrapped in `RequireUser`; `/staff/*` is wrapped in `RequireStaff` and nested in `<StaffLayout />`;
  `/admin` redirects to `/staff`; `*` is the 404 page.
- `src/api.js`: one `request()` helper (adds the `Authorization` header, signs out locally on a 401
  with a token, network error message, 204 handling, JSON parsing, `Error` with `status` and
  `details`), the session token helpers, one exported function per endpoint and `EXPORT_URLS`.
- `src/auth/AuthContext.jsx`: `AuthProvider` and `useAuth()`: `user`, `checking`, `signIn`,
  `register`, `signOut` (4.22).
- `src/auth/RouteGuards.jsx`: `RequireUser` and `RequireStaff`.
- `src/auth/redirects.js`: `loginPathFor`, `safeNext`, `destinationFor` (the `?next=` rules).
- `src/constants.js`: categories with labels and hints, statuses with Tailwind classes, sort
  options, the six districts (id + label, same as the server), Sarajevo bounds and map
  centre/zoom, limits, photo types, storage keys. `districtLabel(id)` turns an id into the name.
  Class names are written out in full so Tailwind's scanner finds them.
- `src/validation.js`: client copy of the rules with friendlier messages; `validateReport`,
  `validateComment`, `validatePhoto`, `validateSignIn`, `validateRegistration`.
- `src/format.js`: `timeAgo` ("3 days ago") with `Intl.RelativeTimeFormat`, `formatDate`,
  `formatPercent`.
- `src/mapIcons.js`: `issueIcon(issue)` and `pinIcon`, the map markers made with `L.divIcon`.
- `src/index.css`: Tailwind directives, global `:focus-visible` ring, component classes (`.btn`,
  `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.input`, `.label`, `.card`, `.micro`, `.link`)
  made with `@apply`, the high-contrast and larger-text rules, reduced-motion rule.

Hooks (`src/hooks/`)
- `useFetch.js`: runs an async loader, tracks `data`, `error`, `loading`; re-runs when `deps`
  change; `reload()` and `setData` for local updates.
- `useStoredState.js`: `useState` mirrored to `localStorage` as JSON.
- `useDisplaySettings.js`: reads and saves the two display options (`cityfix.display`) and toggles the classes `hc` and `text-lg-mode` on `<html>` in a `useLayoutEffect`.
- `useDocumentTitle.js`: sets `document.title` to "Page | CityFix".
- `useFocusOnNavigate.js`: after a route change, scrolls to the top and focuses `<main>`; both
  layouts use it (4.3).
- `useIssueFilters.js`: the filters in the URL query string (2.3).

Pages (`src/pages/`)
- `HomePage.jsx`: hero with a live "N new reports this week · N fixed so far" pill, Report and
  Browse buttons, a tracking-code box and the live map; "What can you report?" category cards;
  "Your neighbours care about these" (top 3 unfixed by "Me too"); "How it works"; a dark band with
  three live numbers.
- `ReportPage.jsx`: the report form (district dropdown, optional map pin) and the success screen
  (see 2.1).
- `IssuesPage.jsx`: URL-synced filters, the "Skip map, go to the list" link, `IssuesMap` and
  the card list below it (see 2.3).
- `IssueDetailPage.jsx`: one issue (`useParams` for the id), photo (Before/After when there is an
  after photo), facts, small static map when the issue has a pin, comments, upvote, timeline;
  special message for 404.
- `TrackPage.jsx`: lookup by code (plain `useState` + async handler, no `useFetch` because it
  runs on submit, not on mount) and the reports saved in this browser.
- `StatusPage.jsx`: the city status page `/status` (4.23).
- `DashboardPage.jsx`: key numbers, the "resolved within 7 days" meter, median time to fix, bars per
  status and category, top districts and the open data box.
- `LoginPage.jsx`: tabs Resident / City staff (they only change heading and helper text) and one
  sign-in form.
- `RegisterPage.jsx`: create a resident account.
- `MyReportsPage.jsx`: "Saved on your account" (`GET /api/issues/mine`) plus "Sent from this
  browser" (localStorage).
- `StaffOverviewPage.jsx`: greeting, 4 KPI cards, map, Most supported, By status / By category,
  Needs action table.
- `StaffQueuePage.jsx`: every report with filters, status/note/after-photo changes and delete.
- `StaffDistrictsPage.jsx`: the district status table for staff.
- `StaffDataPage.jsx`: the open data downloads for staff.
- `NotFoundPage.jsx`: 404 with links home.

Components (`src/components/`)
- `PublicLayout.jsx`: skip link, white header (display settings strip, logo, main nav, "Sign in" or
  `UserMenu`, red "Report a problem" button), `<main>`, footer with "City staff sign-in".
- `StaffLayout.jsx`: skip link, top bar (Menu button on small screens, logo, queue search, "City
  staff" pill, name and municipality, Sign out), left sidebar (Overview, Report queue, Districts,
  Open data, Public site, display settings), `<main>`.
- `UserMenu.jsx`: the signed-in user's name as a disclosure button (`aria-expanded`) with links My
  reports, Staff portal (staff only) and Sign out.
- `AuthCard.jsx`: the frame of the sign-in and register pages, with a dark side panel of live
  city numbers.
- `SkipLink.jsx`: "Skip to content", visible only when focused.
- `PageHeader.jsx`: the page's single `h1` plus intro text.
- `SectionHeading.jsx`: a plain semibold `<h2>`.
- `Kicker.jsx`: a small gray label above a heading (e.g. "Error 403").
- `TextField.jsx`: label + hint + input/textarea + error, wired with `aria-describedby` and
  `aria-invalid`; also exports `FieldError`.
- `CategoryPicker.jsx`: radio cards in a `fieldset`/`legend`.
- `PhotoField.jsx`: file input, preview with object URL (revoked in the effect cleanup), remove
  button. `AfterPhotoInput.jsx`: the after-photo file field used by staff.
- `ErrorSummary.jsx`: list of all errors with links to fields; `forwardRef` so the page can
  focus it.
- `ReportSuccess.jsx`: thank-you screen, focuses its heading.
- `TrackingTicket.jsx`: the code in its own card with a copy button.
- `CopyButton.jsx`: `navigator.clipboard.writeText`, live-region confirmation, fallback message.
- `IssueCard.jsx`: one report in a list, as a white card; whole card clickable via `::after`.
- `IssueFilters.jsx`: the filter form (`role="search"`), district dropdown built from `DISTRICTS`.
- `CityMap.jsx`: the one shared map (OpenStreetMap tiles, kept inside Sarajevo); see 4.12.
- `LocationPicker.jsx`: the optional pin picker on the report form (click + keyboard button).
- `IssuesMap.jsx`: the reports map: markers, popups, legend, "N reports have no pin" line.
- `NearbyReports.jsx`: the "Already reported near this spot" panel on the report form (debounced request, stale-answer guard, "Me too" via `UpvoteButton`).
- `DisplaySettings.jsx`: the two toggle buttons (High contrast, Larger text) with `aria-pressed`.
- `StatusBadge.jsx`: a tinted pill with icon + word for a status.
- `CategoryTag.jsx`: icon + category label.
- `StatusTimeline.jsx`: history as an ordered list (`<ol>`) with icons; shows "by <staff name>".
- `UpvoteButton.jsx`: "Me too" button, remembers voted ids in localStorage.
- `CommentSection.jsx`: comment list and form with validation and live status.
- `MyReportsList.jsx`: reports saved in this browser.
- `NeedsActionRow.jsx`: one row of the staff Needs action table (Start work / Mark fixed / Reject).
- `QueueIssueRow.jsx`: one row of the staff queue (status select, note, after photo, save, delete).
- `MostSupportedList.jsx`, `KeyNumber.jsx`, `BarPanel.jsx`: staff overview pieces.
- `DistrictStatusList.jsx`: the district table and `citySummary` ("4 of 6 districts need attention").
- `OpenDataDownloads.jsx`: the two download links and the privacy note.
- `StatBar.jsx`: a horizontal bar from two divs; width as an inline percentage style.
- `EmptyState.jsx`, `ErrorMessage.jsx` (`role="alert"`, optional retry), `LoadingMessage.jsx`
  (`role="status"`, spinner only with `motion-safe:`).
- `Icons.jsx`: inline SVG icons, all `aria-hidden` and `focusable="false"`; `CategoryIcon` and
  `StatusIcon` pick an icon by id.

---

## 4. The trickier bits explained

### 4.1 `useFetch`: deps and the ignore flag
```js
useEffect(() => {
  let ignore = false;
  ...
  loader().then((result) => { if (!ignore) setData(result); }) ...
  return () => { ignore = true; };
}, [...deps, reloadCount]);
```
- `deps` is the caller's list of values the loader uses (`[id]` on the detail page,
  `[filterKey]` on the browse page, `[]` for "load once"). When one changes, React runs the
  cleanup of the previous effect, then the effect again.
- **Race condition**: if you change a filter quickly, request A (old) might answer after request B
  (new). The cleanup sets `ignore = true` for A's closure, so A's late result is thrown away.
  The same flag avoids setting state after the user left the page.
- `reload` increments `reloadCount`, which is in the dependency list, forcing a re-run ("Try
  again" buttons, and the staff overview after a status change).
- `setData` is returned so a page can update the result without refetching (the detail page adds
  a comment or new upvote count; the staff queue replaces or removes a row).
- In development `StrictMode` runs effects twice (mount, cleanup, mount) to expose bugs; the
  ignore flag makes that harmless.

### 4.2 `store.js`: promise write queue and temp-file rename
- **Problem**: two requests (e.g. two upvotes) both read the file, both add 1, both write. One
  update is lost (read-modify-write race). Node is single-threaded, but `await readFile` yields to
  the event loop, so another request can run between the read and the write.
- **Queue**: `let queue = Promise.resolve()`. `enqueue(task)` does `queue.then(task)`, so a write
  starts only after the previous one finished. `updateIssues` and `updateUsers` both use it: one
  write at a time for both files. `queue = result.catch(() => {})` keeps the chain alive if one
  update fails; the caller still gets the rejection through `result`. A test sends 10 upvotes at
  once and checks all 10 count.
- **Temp file + rename**: `saveJson` writes `db.json.tmp`, then `rename`s it over `db.json`. A
  rename on the same disk is atomic, so a reader (GET requests are *not* queued) or a crash
  mid-write never sees half a JSON file.
- `readIssues` and `readUsers` create their file from the seed if it does not exist (`ENOENT`).
- Registration checks "email already used" *inside* `updateUsers`, so two sign-ups with the same
  email at the same moment cannot both succeed.
- Limitation: works for one Node process only; the whole file is read and written each time.

### 4.3 Focus management on route change (`hooks/useFocusOnNavigate.js`)
- In a SPA, clicking a link does not reload the page, so screen readers do not announce a new page
  and keyboard focus stays on the clicked link in the header.
- The hook watches `pathname`; on a change it scrolls to the top and focuses `<main>` (it has
  `tabIndex={-1}` so it can receive focus from script but is not in the Tab order). A ref
  (`previousPath`) skips the first render, so the initial page load behaves normally. It returns
  the ref that both `PublicLayout` and `StaffLayout` put on their `<main>`.
- Only the *pathname* is watched, so changing filters (query string) does not steal focus.
- Together with `useDocumentTitle` (a unique tab title per page) this mimics a normal page load.
- `ReportSuccess`, the error summary and the staff message line do the same on a smaller scale:
  they focus the element the user needs to hear next.

### 4.4 `ErrorSummary` and `forwardRef`
- `ReportPage` needs a reference to the summary's DOM `<div>` to call `.focus()` on it. A normal
  `ref` prop on a function component (React 18) is not passed through; `forwardRef((props, ref)
  => ...)` receives it as a second argument and attaches it to the `<div>`.
- The div has `tabIndex={-1}` (focusable by script) and `role="alert"` (announced). Each error is
  a link `href="#field-id"`; the click handler calls `preventDefault()` and focuses the field
  directly (for the category, the first radio `category-road`).
- The effect in `ReportPage` runs on every new `errors` object, so focus moves to the summary
  after each failed submit, also when the errors come from the server.

### 4.5 Whole-card link with `::after` (`IssueCard.jsx`)
- The `<article>` has `relative`; the title link has `after:absolute after:inset-0`. Tailwind
  creates a `::after` pseudo-element (with `content: ''`) that stretches over the whole card, so
  clicking anywhere on the card follows the link.
- Why not wrap the whole card in `<a>`? Then the screen reader would read all card text as the
  link name. This way there is **one** link, named by the title, and one Tab stop per card.

### 4.6 The v6 look: flat "clean app" (SPEC.md v6)
- **Tokens** (`client/tailwind.config.js`): `paper` #FAFAFA page background with white cards;
  `ink` #111827 text; `muted` #4B5563 secondary text; `rule` #E5E7EB borders and dividers (never
  used for text); one accent `signal` #C4161C (Sarajevo tram red) with `signal-dark` #8F0F14 for
  hover and high contrast.
- **Contrast ratios** (written in the config comment): ink 17.7:1 on white, muted 7.6:1 on white
  and 7.2:1 on paper, signal 6.0:1 on white, white text on signal 6.0:1 and on signal-dark 9.4:1.
  WCAG AA needs 4.5:1 for normal text, so every pair passes.
- **Type**: one system sans-serif stack (`ui-sans-serif, system-ui, …, Arial`), no web fonts, so
  the app works offline. Headings are `font-semibold` with tight tracking; KPI numbers use
  `tabular-nums` so digits line up.
- **Shape**: cards `rounded-xl`, buttons and inputs `rounded-lg`, badges `rounded-full`. Flat:
  borders instead of shadows.
- **Status badges**: tinted pills with an icon **and** a word (open sky, in progress amber,
  resolved emerald, rejected slate), text at least 6.8:1 on its tint.
- **Header**: white with a gray bottom border, **not sticky**, so it never covers the focused
  element (WCAG 2.4.11); the active nav link is a gray pill and gets `aria-current="page"` from
  `NavLink`.

### 4.7 Express 5: async errors and middleware order
- In Express 4, an error thrown in an `async` handler became an unhandled promise rejection; you
  needed `try/catch` and `next(err)` in every route. **Express 5** catches rejected promises from
  handlers and calls `next(err)` automatically. That is why routes simply `throw` (via
  `parseIssueInput` etc.) and why there is no try/catch in `routes/issues.js`.
- The error handler is recognised by its **four** parameters `(error, req, res, next)`, which is
  why the unused `next` must stay.
- Order in `app.js` matters, because Express runs middleware top to bottom:
  1. `cors()`  2. `express.json()` (parses JSON bodies into `req.body`)  3. `express.static` for
  `/uploads`  4. `/api/health`  5. `attachUser` for every `/api` request  6. `/api/auth`,
  `/api/issues`, `/api/stats`, then the export router (`/api/export.json`, `/api/export.csv`)
  7. `notFound` for remaining `/api` and `/uploads` paths (so they get JSON, never the React page)
  8. (production only) static client files and the catch-all `'/{*path}'` returning `index.html`
  9. `notFound`  10. `errorHandler` last.
- Express 5 uses a newer path syntax: a catch-all must be a *named* wildcard, `'/{*path}'`,
  instead of `'*'`.

### 4.8 multer: memory storage, write after validation
- `multer.memoryStorage()` keeps the uploaded file as a `Buffer` in `req.file.buffer` instead of
  writing it to disk immediately.
- Because multer runs **before** the handler, the text fields are not validated yet when the file
  arrives. If multer wrote to disk and validation then failed, an orphan file would be left behind.
  So the handler validates first (`parseIssueInput`) and only then calls `savePhoto`.
- The file name is `randomUUID()` + an extension chosen from the MIME type, never the user's file
  name (prevents overwriting files and path tricks). `deletePhoto` uses `path.basename` so a
  tampered URL cannot escape the uploads folder.
- Limits: `fileSize` 3 MB (memory use stays bounded), `files: 1`, `.single('photo')` (a file
  under another field name raises `LIMIT_UNEXPECTED_FILE` → 400).
- The route also accepts plain JSON (no photo): multer ignores non-multipart requests and
  `express.json()` already filled `req.body`. The tests use this.

### 4.9 CORS and the proxy
- **Same-origin policy**: the browser blocks a page from reading responses from another origin
  (scheme + host + port). `localhost:5180` and `localhost:4000` are different origins.
- **CORS** is the server's way to allow it: `app.use(cors())` adds
  `Access-Control-Allow-Origin: *` (and answers preflight `OPTIONS` requests).
- **Vite proxy**: in development the browser only ever talks to `localhost:5180`; Vite forwards
  `/api` and `/uploads` to `:4000` server-side. Browser sees same-origin, so CORS is not even
  needed, and the client can use relative URLs (`/api/issues`) that also work in production,
  where Express serves the client and the API from the same port.
- `cors()` stays so the API can be called from other origins. Note that `cors()` with no options
  allows every origin; that is fine because we use a header token, not cookies (a browser does not
  add our token to another site's requests).

### 4.10 What the browser stores (`localStorage`)
- `localStorage` is a key/value string store per origin, synchronous, about 5 MB, readable by any
  script on the page, and it survives a reload and a browser restart.
- Keys: `cityfix.myReports` (reports sent from this browser), `cityfix.upvoted` (voted ids),
  `cityfix.display` (high contrast, larger text) and `cityfix.session` (the sign-in token, a plain
  string).
- Values are strings, so `useStoredState` uses `JSON.stringify`/`JSON.parse` and wraps access in
  `try/catch` (private mode or full storage). If storage is blocked the token cannot be kept, so the
  visitor simply stays signed out.
- Weakness: a script injected into the page (XSS) could read the token. React escapes text output,
  which helps. A production app could use an HttpOnly cookie instead, which scripts cannot read.

### 4.11 Other details worth knowing
- **Controlled radio cards** (`CategoryPicker`): the real `<input type="radio">` is `sr-only`
  (visually hidden, still focusable). The label is styled with `peer-checked:` and
  `peer-focus-visible:` (Tailwind `peer` = style a sibling based on the input's state).
- **Skip link**: `sr-only focus:not-sr-only focus:fixed`: invisible until focused with Tab.
- **Tracking codes**: `crypto.randomInt` (cryptographically random), 36^6 ≈ 2.2 billion
  combinations, a `do...while` loop guarantees uniqueness against existing codes. The track lookup
  uppercases and trims so `cf-ab12cd ` works.
- **Stats**: `countBy` starts every known value at 0, so the dashboard shows empty categories as
  0; `resolutionRate` guards against division by zero.
- **Sorting**: ISO date strings compare correctly as text (`localeCompare`); upvotes ties fall
  back to newest first.
- **`StatBar`**: width is an inline style because the percentage is dynamic; Tailwind cannot
  generate classes for runtime values.
- **Why class names are written out in `constants.js`**: Tailwind scans source files for complete
  class strings at build time; a class built like `` `bg-${color}-600` `` would not be generated.
- **`PhotoField` object URL**: `URL.createObjectURL(file)` creates a temporary URL for the preview;
  the effect cleanup calls `revokeObjectURL` to free memory when the file changes.
- **`IssueDetailPage` `setIssue`**: after posting a comment or upvote, the page updates its local
  copy immutably (`{ ...current, comments: [...current.comments, comment] }`) instead of
  refetching.

### 4.12 The map, the pin and the districts

**Libraries.** `leaflet` draws the map; `react-leaflet` wraps it in React components. They are the
only things we added to the class stack. The map CSS comes from `import 'leaflet/dist/leaflet.css'`
in `main.jsx`.

**`CityMap.jsx`: the one base map.** `MapContainer` creates the map with a `center`, `zoom`,
`minZoom={11}` and `maxBounds` (the Sarajevo box padded a little, `MAP_MAX_BOUNDS`) with
`maxBoundsViscosity={1}`, so the user cannot drag away from Sarajevo. `scrollWheelZoom` is off so
scrolling the page never gets stuck on the map. A `TileLayer` with the URL template
`https://tile.openstreetmap.org/{z}/{x}/{y}.png` fetches the picture squares (tiles) and shows the
required OpenStreetMap attribution. Everything inside (`Marker`, `Popup`, our own components) is a
child of `MapContainer`. `forwardRef` hands the Leaflet map object to the parent, which
`LocationPicker` uses to read the map centre. `interactive={false}` spreads options that switch off
dragging, zoom and keyboard, which gives the still map on the detail page.

**Accessible name.** react-leaflet gives unknown props to Leaflet, not to the `<div>`, so
`whenReady` sets `role="region"` and `aria-label` on Leaflet's container element by hand.

**Markers with `L.divIcon` (`mapIcons.js`).** Leaflet's default marker is an image file whose path
breaks in Vite builds. A `divIcon` is plain HTML we style with Tailwind classes, which also lets us
draw the status colour (`markerClass` from `constants.js`) **and** the category letter, so a marker
never relies on colour alone. `className: ''` removes Leaflet's default white box. The letter is
`aria-hidden`; the `title` set in `IssuesMap` (title, status, category) is the accessible name.

**`LocationPicker.jsx`: click handler.** `useMapEvents({ click })` is a hook that only works
*inside* the map, so a tiny child component `PlacePinOnClick` calls it and returns `null`. The
clicked `latlng` is rounded to 6 decimals (about 10 cm) and stored in the form's state as
`{ lat, lng }` or `null`. The placed pin is a `Marker` with `interactive={false}`, so a click on it
still reaches the map and moves the pin.

**Keyboard path.** The map container can be focused: arrow keys pan it. The button "Place pin at map
centre" reads `mapRef.current.getCenter()` and sets the pin there; "Remove pin" clears it and moves
focus back to the place button (the remove button disappears). The chosen coordinates are written
as text in an `aria-live="polite"` line, and a hint explains that the pin is optional.

**Why the pin is optional.** A keyboard or screen-reader user must be able to report with
district + address alone, and the map needs internet for its tiles. So the form never requires a
pin, the API accepts `location: null`, and Browse says how many results have no pin and are only
in the list.

**Home map, Browse map, staff map and detail map.** The map is never hidden behind a toggle: Home
shows every report with a pin in the hero, Browse shows the filtered reports above the list with a
"Skip map, go to the list" link before it, and the staff overview has a map card. `IssuesMap`
filters the issues that have a `location` and draws a `Marker` with a `Popup` (title, status badge,
link to the detail page) for each; the list is the accessible alternative. `IssueDetailPage` shows
a small non-interactive map (zoom 16) only when the issue has a location.

**Validation of the pin (`parseLocation` in `server/src/validation.js`).**
- *Both or neither:* sending only `lat` or only `lng` gives `details.location`: "Send both lat and
  lng, or neither". Blank (`''`, missing, `null`) counts as not sent.
- *Bounds:* `SARAJEVO_BOUNDS` is latitude 43.78 to 43.92, longitude 18.20 to 18.50. A point outside
  gets "Must be a point inside Sarajevo". The client checks the same box (`isInsideSarajevo`) for a
  quick message.
- *Multipart text to numbers:* `FormData` can only send text, so `lat` and `lng` arrive as strings
  like `"43.857"`. `Number(...)` converts them; text that is not a number becomes `NaN`, and
  `NaN >= min` is false, so it falls outside the bounds and is rejected. JSON bodies may send
  `location: { lat, lng }` instead. The stored issue always has `location: { lat, lng }` (numbers)
  or `null`.

**District ids vs labels.** `DISTRICTS` is a list of `{ id, label }`, for example
`{ id: 'ilidza', label: 'Ilidža' }`. The database, the API, the URL (`?district=ilidza`) and the
stats use the id; the UI shows the label (`districtLabel(id)`). Reasons: ids are stable and ASCII
(no `ž`, spaces or capital letters in URLs and filters), the server can check the value against a
fixed list instead of accepting any free text, and a label can be renamed or translated without touching stored data. Search also
matches the label (`matchesSearch` in `routes/issues.js`), so typing "Ilidža" works.

### 4.13 Haversine distance (`server/src/geo.js`)
Latitude and longitude are angles, not metres, so subtracting them does not give a distance, and
one degree of longitude is shorter than one degree of latitude. The haversine formula treats the
Earth as a sphere (radius 6,371,000 m) and computes the length of the shortest path along its
surface between two points. For Sarajevo the error is far below 1%, which is plenty for "is this
report within 150 m?". The nearby endpoint filters open and in-progress reports with a pin,
computes the distance for each, keeps those within the radius, sorts nearest first and returns at
most 5. A unit test checks the function against a known distance.

### 4.14 Nearby: debounce and the stale-answer guard (`NearbyReports.jsx`)
When the pin moves, an effect starts a `setTimeout` of 400 ms. If the pin moves again before it
fires, the effect cleanup runs `clearTimeout`, so dragging sends one request instead of many
(this is debouncing). The request itself can still be slow: if the answer for an old pin arrives
after the user moved on, it must not replace the list for the new pin. The cleanup sets
`cancelled = true`, and the code only calls `setIssues` while `cancelled` is false. This is the
same idea as the `ignore` flag in `useFetch`. If the request fails, the panel just shows nothing,
because it is only a hint and the form still works.

### 4.15 Multipart vs JSON for the status PATCH
The staff status route has to accept two kinds of body. Without a file, the client sends JSON
(`Content-Type: application/json`). With an after photo it sends `multipart/form-data`, built
with `FormData`, because a file cannot be put into JSON. On the server, multer
(`uploadAfterPhoto`) only parses multipart bodies and leaves JSON alone, so one route handles both.
The server accepts `afterPhoto` only when the new status is `resolved`; a new after photo replaces
the old file, which is deleted. The detail page shows the "Before" and "After" photos side by side.

### 4.16 Display settings: html classes and `useLayoutEffect`
High contrast and larger text are saved in `localStorage` as `cityfix.display`. The hook
`useDisplaySettings` toggles the classes `hc` and `text-lg-mode` on `<html>`, and `index.css`
styles everything from those classes: larger text sets the root font size to 125%, so every `rem`
size grows; high contrast makes text black on white, turns light gray borders into 2px black ones,
darkens the red to `#8F0F14` (about 9:1 on white), underlines every link, turns dark panels into
black-on-white and draws a thicker black focus ring. It uses `useLayoutEffect` instead of
`useEffect` because it runs before the browser paints, so the first frame already has the right
look and nothing flashes. The buttons use `aria-pressed` so screen readers announce on/off, and a
tick shows the state without relying on colour. Both layouts include the buttons (public: top
strip of the header; staff: bottom of the sidebar).

### 4.17 What lint and CI do
ESLint reads the code without running it and reports likely mistakes: unused variables, missing
`key` props, hooks used wrongly. It has one config file per project (`eslint.config.js`, the
"flat config" of ESLint 9). `npm run lint` at the root runs both. The workflow
`.github/workflows/ci.yml` runs on every push and pull request on a clean Ubuntu machine: it
installs Node 22, runs `npm ci` (installs exactly what the lock files say) in the root, server and
client, then `npm run lint`, `npm test` and `npm run build`. If any step fails, the badge in the
README turns red, so a broken change is noticed before it is merged.

### 4.18 Accounts, roles and the sign-in flow (SPEC.md v7)
- A user is `{ id, name, email, role, municipality, passwordHash, createdAt }` in
  `server/data/users.json`. `role` is `resident` or `staff`. The browser only ever sees
  `{ id, name, email, role, municipality }` (`toPublicUser` in `server/src/users.js`).
- `POST /api/auth/register` always creates a `resident`. Staff accounts exist only in
  `users.seed.json`, so nobody can make themselves staff.
- `POST /api/auth/login` and `/register` answer `{ token, user }`. The client stores the token and
  sends it on every request as `Authorization: Bearer <token>`. `GET /api/auth/me` tells who owns a
  token; `POST /api/auth/logout` forgets it (204).
- Demo accounts: staff Amra Hodžić (Centar municipality) and Haris Begić (Novi Grad
  municipality), resident Emir who owns two seeded reports. Passwords: README → Demo accounts.

### 4.19 Passwords (`server/src/auth/passwords.js`)
- `hashPassword` makes 16 random bytes of **salt**, runs `scrypt(password, salt, 64)` and stores
  `"<saltHex>:<hashHex>"`. The password itself is never stored.
- `verifyPassword` splits the stored string, runs scrypt again with the same salt and compares the
  two results with `timingSafeEqual`.
- **Why scrypt and not plain SHA-256?** SHA-256 is built to be fast: a stolen file of SHA-256
  hashes can be guessed billions of times per second on a graphics card. scrypt is deliberately
  slow and needs a lot of memory, so each guess is expensive.
- **Why a salt?** Two users with the same password get different hashes, and ready-made tables
  of precomputed hashes ("rainbow tables") are useless.
- **Why `timingSafeEqual`?** A normal comparison stops at the first different byte, so the
  response time could leak how many bytes were right. `timingSafeEqual` always takes the same time.
- It is built into Node (`node:crypto`), so no extra npm package; `promisify` turns scrypt's
  callback into a promise we can `await`.

### 4.20 Sessions (`server/src/auth/sessions.js`)
- `createSession(userId)` makes a token with `randomBytes(32).toString('hex')`: 64 hex characters,
  impossible to guess. It stores `token → { userId, expiresAt }` in a `Map` in memory; a session
  lives 7 days.
- `getSession(token)` returns the session or `null`; an expired one is deleted when it is found.
- **Restart signs everyone out**, because the `Map` lives in the Node process's memory and is
  gone when the process stops. We accept that for a course project and say so in the README. On
  the client, `api.js` sees the 401, clears the saved token and `AuthContext` sets `user` to null.
- **Trade-offs.** *Database sessions* (a sessions table) would survive restarts and work with several
  servers, but need a database. *JWT* (a signed token containing the user id) needs no storage at
  all, but cannot easily be cancelled before it expires (sign out or a blocked account), and you
  must manage a secret key. Our `Map` is the simplest thing that is still secure: random token,
  server-side expiry, real sign-out.

### 4.21 Middleware: `attachUser`, `requireUser`, `requireStaff` (`server/src/middleware/auth.js`)
- `bearerToken(req)` reads the `Authorization` header and returns the part after `Bearer `.
- `attachUser` runs on **every** `/api` request (registered in `app.js`). With a valid token it
  sets `req.user` to the public user; otherwise it leaves `req.user` undefined and calls `next()`.
  It never answers with an error, because most routes are open to everyone.
- `requireUser` → `401 { error: 'Please sign in' }` without a user (used by `/api/issues/mine` and
  `/api/auth/me`).
- `requireStaff` → 401 without a user, `403 { error: 'City staff only' }` for a resident. It
  protects `PATCH /api/issues/:id/status` and `DELETE /api/issues/:id`.
- **401 vs 403**: 401 = "we do not know who you are" (sign in and try again); 403 = "we know who
  you are, and you are not allowed".
- **Same login error**: unknown email and wrong password both give
  `401 { error: 'Wrong email or password' }`, so an attacker cannot use the login form to find out
  which emails have an account.
- **`toPublicIssue`** (`routes/issues.js`): every issue in a response goes through this one
  function, which copies the issue and deletes `userId`. Otherwise anyone could link public reports
  to an account, for example to see everything one person reported. Doing it in one place means a
  new route cannot forget it. The open data export uses a list of allowed fields
  (`toExportRecord`), so `userId` is not there either.
- **Reporting needs no account.** `POST /api/issues` has no `requireUser`. When `req.user` exists
  the issue gets `userId` (for My reports) and the name defaults to the account name; otherwise
  `userId` is `null`. A low barrier is the core idea of CityFix, so accounts stay optional.

### 4.22 Client auth: `AuthContext`, route guards and `?next=`
- `AuthProvider` (`client/src/auth/AuthContext.jsx`) is a React context with `user`, `checking`,
  `signIn`, `register` and `signOut`, so every component can call `useAuth()` instead of passing
  the user down through props.
- On page load, if a token is saved, it calls `GET /api/auth/me`. While that runs, `checking` is
  true and the guards show "Checking your sign-in…" instead of sending a signed-in user to `/login`
  by mistake. A dead token is cleared.
- `RequireUser` (`/my-reports`): not signed in → `<Navigate to="/login?next=/my-reports">`.
  `RequireStaff` (`/staff/*`): not signed in → `/login?next=…`; a resident gets a 403 "City staff
  only" page inside the public layout with links home and to My reports.
- These guards are only for a good user experience. The **real** protection is on the server
  (`requireStaff`): anyone can change the JavaScript in their own browser.
- `safeNext` (`auth/redirects.js`) only accepts a `next` that starts with `/` and not `//`, so a
  link like `/login?next=https://evil.example` cannot send people to another site after sign-in
  (an "open redirect"). `destinationFor` sends staff to `/staff` (or their `/staff/...` next) and
  residents to `next` or `/my-reports`, never into `/staff`.
- After a successful sign-in, `LoginPage` re-renders with a `user` and returns
  `<Navigate to={destinationFor(user, next)} replace />`.

### 4.23 Two layouts, city status and dashboard numbers
- **Why two layouts?** Residents and staff have different jobs. One shared layout looked like an
  admin panel to residents. `PublicLayout` has a simple top nav and the big "Report a problem"
  button; `StaffLayout` has a work-tool layout: top bar with a queue search, left sidebar
  (Overview, Report queue, Districts, Open data, Public site). Both have the skip link, one `<main>`
  and `useFocusOnNavigate`. In `App.jsx` they are two separate layout routes.
- **City status page** (`/status`, `computeDistrictStatus` in `server/src/stats.js`): for each of
  the six districts: `unresolved` (open + in progress), `oldestUnresolvedDays`,
  `resolvedLast30Days` and a `state`: `clear` (nothing unresolved), `needs_attention` (the oldest
  unresolved report has waited **14 days** or more, `ATTENTION_AFTER_DAYS`) or `in_hand`. The
  headline is one sentence, e.g. "4 of 6 districts need attention". The state is shown with icon +
  word, not colour alone. Staff see the same table at `/staff/districts`, and the Needs action
  table marks rows waiting 14 days or more as overdue.
- **Dashboard numbers** (`computeStats`): `newThisWeek` and `newPreviousWeek` (reports created in
  the last 7 days and the 7 days before); `resolvedWithin7DaysRate`: among resolved reports, the
  share fixed within 7 days of being reported; `medianDaysToResolve`: the middle value of "days
  from report to fix". The fix date is the last history step that set `resolved` (`resolvedAt`).
- **Why the median and not the average?** One report that took 200 days would pull the average
  up a lot; the median shows the typical case. For an even count it is the average of the two
  middle values.
- The functions get `now` as a parameter instead of reading the clock, so tests use a fixed date
  and know the exact answer.

### 4.24 Open data export (`server/src/export.js`, `routes/export.js`)
- `GET /api/export.json` and `GET /api/export.csv` return every report, newest first, with only
  these fields: id, trackingCode, title, category, district, status, upvotes, createdAt,
  updatedAt, lat, lng (`EXPORT_FIELDS`, `toExportRecord`).
- **Left out on purpose**: reporter name, comments, description, address, photos and `userId`.
  Names and comments are personal data; open data should share facts about the problem, not about
  the people. Because `toExportRecord` lists the allowed fields (an allow-list), a new private
  field can never leak by accident.
- **CSV rules**: a header row, rows end with `\r\n`; a value with a comma, quote or line break is
  wrapped in quotes and inner quotes are doubled (`say "hi"` → `"say ""hi"""`); `null` becomes an
  empty cell. `Content-Disposition: attachment; filename="cityfix-sarajevo.csv"` makes the browser
  download it.
- **UTF-8 BOM**: the CSV route sends the invisible character `\uFEFF` first (`routes/export.js`),
  which tells Excel the file is UTF-8, so names like "Ilidža" and "Vogošća" are not garbled.
- **Formula injection**: a spreadsheet treats a cell that starts with `=`, `+`, `-` or `@` as a
  formula. A resident could type a title like `=HYPERLINK(...)` and it would run on a city
  worker's computer when they open the file. So `toCsv` puts an apostrophe `'` in front of any text
  cell that starts with one of these characters; the spreadsheet then shows it as plain text.
- The download links and a privacy note ("reporter names and comments are never included") are on
  the public dashboard and at `/staff/data` (`OpenDataDownloads.jsx`).

---

## 5. Likely exam questions with model answers

### Project-specific

1. **What problem does CityFix solve?**
   Small urban defects are under-reported and reports disappear without feedback. CityFix gives a
   no-account way to report, a public status history, a tracking code, and "Me too" votes to show
   priority, making cities cleaner, safer and more accessible.

2. **How is the project structured?**
   Two npm projects: `server/` (Express REST API, JSON file storage, tests) and `client/` (React +
   Vite + Tailwind). The root `package.json` runs both with `concurrently`.

3. **Where is the data stored and why not a database?**
   Issues in `server/data/db.json`, accounts in `server/data/users.json`, read and written only
   through `store.js`. No installation, easy to inspect, reliable for a demo. Limitation: single
   process, whole file rewritten on every change.

4. **How do you prevent two requests from corrupting the file?**
   `updateIssues` and `updateUsers` chain every write on one promise queue so read-modify-write
   cycles run one at a time, and `saveJson` writes to a temp file and renames it (atomic). A test
   fires 10 simultaneous upvotes and checks all 10 are counted.

5. **What happens when validation fails on the server?**
   The `parse...` function throws a `ValidationError` with a `details` object. Express 5 passes it
   to `errorHandler`, which responds `400 { error: 'Validation failed', details }`. The client puts
   each message next to its field.

6. **Why validate on both client and server?**
   Client validation gives instant feedback without a round-trip; server validation is the real
   protection because anyone can send requests without our UI (curl, devtools).

7. **How is the photo upload handled?**
   The client sends `FormData` (multipart). multer parses it into memory, rejects wrong types and
   files over 3 MB, the route validates the text fields, then `savePhoto` writes it to `uploads/`
   with a random UUID name. Express serves `/uploads` statically.

8. **Can someone upvote many times?**
   Yes, technically. The "once per browser" rule is enforced only on the client (voted ids in
   localStorage). The server accepts every upvote request. We chose simplicity and say so openly;
   a real version would need rate limiting or votes tied to accounts.

9. **How are tracking codes generated and kept unique?**
   `createTrackingCode` builds `CF-` plus 6 characters picked with `crypto.randomInt` from A–Z and
   0–9, and repeats while the code is already in the set of existing codes. It runs inside
   `updateIssues`, so no other write can add the same code at the same time.

10. **Why are `/nearby`, `/mine` and `/track/:code` declared before `/:id`?**
    Express tries routes in the order they are registered, and `/:id` matches any single path
    segment. If `/:id` came first, `GET /api/issues/mine` would look for an issue with the id
    "mine" and answer 404. Rule: specific paths before parameter routes.

11. **What does `app.js` export and why is it separate from `index.js`?**
    `createApp()` returns the configured app without calling `listen`. Tests pass it to
    supertest, which handles the port itself; `index.js` is the only place that starts the server.

12. **How do the tests avoid touching real data?**
    `helpers.js` creates a temp folder and sets `DB_FILE`, `USERS_FILE` and `UPLOADS_DIR` before
    importing the app; `beforeEach` resets both files from the seed; `after` deletes the folder.

13. **How do the Browse page and the staff queue keep filters in the URL?**
    `useIssueFilters` reads them with `useSearchParams`; changing a filter calls
    `setSearchParams(next, { replace: true })`; `useFetch` depends on the filters, so the list
    reloads. Links can be shared and bookmarked.

14. **What does `useFetch` return and why the `ignore` flag?**
    `{ data, setData, error, loading, reload }`. The cleanup sets `ignore = true` so a response
    from an outdated request (inputs changed or page left) cannot overwrite newer state.

15. **Why is there a Vite proxy?**
    So the browser calls `/api/...` on its own origin (5180) and Vite forwards to Express (4000).
    No CORS issues in development, and the same relative URLs work in production.

16. **What happens in production?**
    `npm run build` creates `client/dist`; `npm start` runs Express, which serves the API, uploads
    and the static client, and returns `index.html` for other GET paths so React Router can
    render `/issues/123` or `/staff/queue` on a full page load.

17. **How do you show status without relying on colour?**
    `StatusBadge` combines a tinted colour, an icon (`StatusIcon`) and the text label. Timeline
    entries, map markers (category letter) and the district states also use text.

18. **What accessibility features can you demonstrate?**
    Skip link, visible focus ring, keyboard-only use, focus moved to `<main>` on navigation, unique
    page titles, labelled fields with `aria-describedby`/`aria-invalid`, focused error summary with
    `role="alert"`, live regions for results and confirmations, alt text, reduced motion, rem
    units, high-contrast and larger-text modes, and keyboard tabs on the sign-in page.

19. **Why are there two "My reports" lists?**
    Reports sent while signed in are linked to the account (`userId`), so `GET /api/issues/mine`
    finds them on any device. Anonymous reports have no owner, so the browser remembers
    `{ id, trackingCode, title, createdAt }` in localStorage. `MyReportsPage` shows both: "Saved on
    your account" and "Sent from this browser".

20. **How is the dashboard chart made without a library?**
    `StatBar` renders a gray track div with an inner coloured div whose `width` is `percent%`. The
    bar is `aria-hidden`; the count and percentage are printed as text.

### Accounts, security and the two portals

21. **What kinds of users are there?**
    Visitors without an account (can do everything public, including reporting), residents (plus
    My reports) and city staff (plus the staff portal: change status, after photo, delete). Register
    always makes a resident; staff accounts come only from the seed file.

22. **How are passwords stored?**
    Never as text. `hashPassword` makes a random 16-byte salt and stores
    `"<saltHex>:<scrypt hash hex>"` (`server/src/auth/passwords.js`). To check a login we hash the
    typed password again with the stored salt and compare.

23. **Why not store plain text, or plain SHA-256?**
    Plain text: anyone who sees `users.json` has every password, and people reuse passwords. SHA-256
    is fast, so an attacker can try billions of guesses per second. scrypt is made to be slow and
    memory-hungry, so guessing is very expensive. The salt makes equal passwords look different and
    makes precomputed tables useless.

24. **What does `timingSafeEqual` protect against?**
    A timing attack. A normal comparison stops at the first wrong byte, so a slightly longer response
    time would tell an attacker they got more bytes right. `timingSafeEqual` always compares every
    byte, so the time reveals nothing.

25. **What is a session token here, and where is it kept?**
    `randomBytes(32).toString('hex')`, 64 random hex characters. The server keeps
    `token → { userId, expiresAt }` in a `Map` (`auth/sessions.js`), valid 7 days. The browser keeps
    the token in `localStorage` (`cityfix.session`).

26. **Why does restarting the server sign everyone out?**
    The `Map` lives in the memory of the Node process. When the process stops, the map is gone, so
    every old token is unknown and gets a 401. The client then clears its token. We accepted this
    for a course project and documented it.

27. **Why not JWT or sessions in a database?**
    A database session table would survive restarts, but we have no database. A JWT needs no
    storage, but it stays valid until it expires even after sign-out, unless you add a block list,
    and you have to manage a secret key. The in-memory `Map` is the simplest secure choice: real
    sign-out and server-side expiry.

28. **How does the server know who sent a request?**
    The client sends `Authorization: Bearer <token>` (added in one place, `request()` in `api.js`).
    `attachUser` reads it on every `/api` request, looks up the session and the user, and sets
    `req.user`. Without a valid token `req.user` stays undefined; that is not an error.

29. **What do `requireUser` and `requireStaff` do?**
    They are middleware put in front of a route. `requireUser` answers 401 "Please sign in" if
    `req.user` is missing. `requireStaff` answers 401 if not signed in and 403 "City staff only" if
    the user is a resident; otherwise it calls `next()`.

30. **401 vs 403?**
    401 means "not authenticated": we do not know who you are, so sign in. 403 means
    "authenticated but not allowed": we know you are Emir, a resident, and residents cannot change
    a status.

31. **Why does login give the same error for an unknown email and a wrong password?**
    If the messages were different, anyone could type emails into the login form and learn which
    ones have an account (user enumeration). "Wrong email or password" reveals nothing.

32. **Why is `userId` removed from every response?**
    Reports are public. If `userId` were sent, anyone could group reports by owner and see what one
    person reported and where they live or walk. `toPublicIssue` deletes it in one place, so no
    route can forget it, and the export only copies allowed fields. Tests check that `userId` and
    `passwordHash` never appear.

33. **Why can people still report without an account?**
    A low barrier is the whole point: a two-minute report with no sign-up. Accounts are only a
    convenience (all your reports in one place). `POST /api/issues` has no `requireUser`; anonymous
    reports get a tracking code as before.

34. **How does the client know who is signed in?**
    `AuthContext` holds `user`. On page load it calls `GET /api/auth/me` with the saved token;
    while waiting, `checking` is true so the guards do not redirect too early. `signIn`, `register`
    and `signOut` update the token and `user`.

35. **What do `RequireUser` and `RequireStaff` do, and are they security?**
    They wrap routes in `App.jsx`: not signed in → redirect to `/login?next=<this page>`;
    `RequireStaff` shows a 403 page to residents. They are only for user experience. The real check
    is `requireStaff` on the server, because anyone can edit JavaScript in their own browser.

36. **What is the `?next=` parameter and why is `safeNext` needed?**
    It remembers where you wanted to go before signing in. `safeNext` only accepts paths that start
    with `/` but not `//`, so a crafted link cannot send users to another website after sign-in (an
    open redirect, often used for phishing).

37. **Why two layouts, `PublicLayout` and `StaffLayout`?**
    Residents want to report fast and see fixes; staff work through a queue. One layout for both
    looked like an admin panel to residents. So the public site has a simple top nav with the red
    "Report a problem" button, and the staff portal has a top bar with search and a sidebar. Both
    share the skip link, `<main>` focus handling and display settings.

38. **How does a staff member see who changed a status?**
    The PATCH route pushes `{ status, note, by: req.user.name, at }` onto the history, and
    `StatusTimeline` shows "by Amra Hodžić". The name comes from the server's session, not from the
    request body, so nobody can fake it.

### Transparency and open data

39. **When does a district "need attention" on the city status page?**
    When its oldest unresolved (open or in progress) report has waited 14 days or more
    (`ATTENTION_AFTER_DAYS` in `server/src/stats.js`). No unresolved reports is "clear"; otherwise
    "in hand".

40. **What do "median time to fix" and "resolved within 7 days" mean?**
    For each resolved report we take the days from `createdAt` to the history step that set
    `resolved`. The median is the middle of those numbers; "resolved within 7 days" is the share of
    resolved reports where that number is 7 or less.

41. **Why the median instead of the average?**
    A few very slow cases would pull the average up. The median shows what a typical resident can
    expect.

42. **What is in the open data export and what is left out?**
    id, tracking code, title, category, district, status, support count, dates and coordinates, as
    CSV or JSON. Reporter names, comments, descriptions, addresses, photos and `userId` are left out
    for privacy. `toExportRecord` lists the allowed fields, so nothing private slips in.

43. **How is the CSV made safe and readable?**
    Values with commas, quotes or line breaks are quoted and inner quotes doubled (RFC 4180). The
    file starts with a UTF-8 BOM so Excel shows letters like ž and ć correctly. Cells starting with
    `=`, `+`, `-` or `@` get an apostrophe in front, so a spreadsheet shows them as text instead of
    running them as formulas (CSV or formula injection).

### React

44. **What is the difference between props and state?**
    Props are inputs passed from a parent and read-only inside the component (e.g. `issue` in
    `IssueCard`). State is data a component owns and changes with its setter, causing a re-render
    (e.g. `values` in `ReportPage`).

45. **What is a controlled input?**
    An input whose `value` comes from React state and whose `onChange` updates that state, so React
    is the single source of truth. All text fields in `ReportPage` and `LoginPage` are controlled.
    The file input is the exception: its value cannot be set from script, only cleared.

46. **What does `useEffect` do and what is the dependency array?**
    It runs side effects (fetching, focusing, setting `document.title`) after render. It re-runs
    when a value in the dependency array changes; `[]` means once after mount. The returned function
    is the cleanup, run before the next effect and on unmount (e.g. `revokeObjectURL`,
    `ignore = true`).

47. **Why do lists need a `key`?**
    React uses keys to match list items between renders, so it updates, moves or removes the right
    element and keeps each item's state. We use stable ids (`issue.id`, `comment.id`), not the array
    index, where items can change order.

48. **What is a custom hook? Give examples from the project.**
    A function starting with `use` that calls other hooks to reuse stateful logic. `useFetch`
    (loading/error/data), `useStoredState` (state persisted to storage), `useDocumentTitle`,
    `useFocusOnNavigate`, `useIssueFilters`, and `useAuth`.

49. **What is React context and why use it for the signed-in user?**
    Context lets a value be read by any component below the provider without passing it through
    every level as props. Header, guards, pages and the staff layout all need the user, so
    `AuthProvider` wraps the app and components call `useAuth()`.

50. **Rules of hooks?**
    Call hooks only at the top level of a component or custom hook (not in loops, conditions or
    nested functions), so React can match them by call order on every render.

51. **What is `useRef` used for here?**
    For DOM access without re-rendering: focusing `<main>`, the error summary, the success heading
    and the staff message line, clearing the file input; and in `useFocusOnNavigate` to remember the
    previous path between renders.

52. **Why the functional form `setValues((current) => ...)`?**
    It always works on the latest state, even if several updates are queued in one event, instead of
    a possibly stale value captured in the closure.

53. **How does React Router work in this app?**
    `BrowserRouter` uses the History API; `<Routes>`/`<Route>` map paths to page components.
    `PublicLayout` and `StaffLayout` are layout routes that render shared parts and an `<Outlet />`
    for the child page. `Link`/`NavLink` change the URL without a reload; `<Navigate>` redirects
    (guards, `/admin` → `/staff`); `useParams` reads `:id`; `useSearchParams` reads the query string;
    `path="*"` is the 404.

54. **What does `StrictMode` do?**
    Development-only checks: it renders components and runs effects twice to reveal side effects
    that are not cleaned up. It has no effect in production builds.

### HTML, CSS, Tailwind

55. **Why use semantic elements like `<main>`, `<nav>`, `<article>`, `<dl>`?**
    They give meaning that browsers and assistive technology use (landmark navigation, list
    counts), improve SEO and need fewer ARIA attributes. Example: issue facts and KPI cards use
    `<dl>/<dt>/<dd>`, the timeline is an `<ol>` because order matters, and each layout has two named
    `<nav>`s ("Main"/"Staff", or "Staff portal").

56. **What is Tailwind and how does a utility class work?**
    A CSS framework of single-purpose classes (`p-5` padding 1.25rem, `rounded-xl`, `text-lg`).
    You compose them in `className`. At build time Tailwind scans the files listed in `content` and
    generates only the classes actually used.

57. **What do responsive prefixes like `sm:` and `lg:` mean?**
    Mobile-first breakpoints: unprefixed classes apply to all sizes, `sm:` from 640px, `md:` 768px,
    `lg:` 1024px up. Example: the staff sidebar is `hidden … lg:block`, so on phones it sits behind
    a Menu button.

58. **What are `@apply` and `@layer components` for?**
    `@apply` puts Tailwind utilities into a normal CSS class (`.btn-primary`, `.card`), so repeated
    styles are defined once. `@layer components` places them in Tailwind's component layer so
    utilities can still override them.

59. **What do `hover:`, `focus:`, `focus-visible:`, `peer-checked:`, `after:` and `motion-safe:`
    do?** State and pseudo-element variants: style on hover, on focus, on keyboard focus only, when a
    sibling `peer` input is checked, on the `::after` pseudo-element, and only when the user has not
    asked for reduced motion.

60. **Why rem instead of px?**
    rem is relative to the root font size, so if a user increases their browser's default text size,
    or turns on our Larger text mode (root 125%), the whole layout scales.

61. **Flexbox vs Grid?**
    Flexbox lays out in one dimension (a row of buttons, `flex flex-wrap gap-3`); Grid in two (the
    KPI cards `sm:grid-cols-2 xl:grid-cols-4`, the home hero `lg:grid-cols-2`).

62. **What is `position: relative` / `absolute` doing in the card?**
    An absolutely positioned element is placed relative to its nearest positioned ancestor. The
    `relative` card is that ancestor, so the link's `::after` with `inset-0` covers exactly the card.

63. **What are the v6 design tokens and why only one accent colour?**
    `paper`, `ink`, `muted`, `rule` and one red `signal` (with `signal-dark`), in
    `tailwind.config.js`. One accent means red always means "the main action or a link", which keeps
    the look calm and makes the important button easy to find. Status colours are separate and always
    come with an icon and a word.

64. **Why no web fonts?**
    The demo must work offline, and downloading fonts slows the first paint. The system font stack
    uses fonts already on the computer (San Francisco, Segoe UI, Roboto, Arial).

### JavaScript, Node.js, Express

65. **What is the Node.js event loop?**
    Node runs JavaScript on one thread. Slow I/O (files, network) is handed to the system; when it
    finishes, its callback or promise continuation is queued and the event loop runs it. So one
    process serves many requests, as long as no code blocks the thread for long. That is also why
    we use the async `scrypt`, not `scryptSync`.

66. **CommonJS vs ES modules?**
    CommonJS uses `require`/`module.exports`; ES modules use `import`/`export`, are the JavaScript
    standard, and allow top-level `await`. We set `"type": "module"` in `server/package.json`.
    Without `__dirname` in ESM, `config.js` computes it with `fileURLToPath(import.meta.url)`.

67. **What is middleware in Express? Why does order matter?**
    A function `(req, res, next)` that can read/modify the request, end the response, or call
    `next()` to continue. Express runs them in registration order: body parsing and `attachUser`
    must run before routes that read `req.body` or `req.user`, routes before the 404 handler, and the
    error handler last.

68. **How does Express know a function is an error handler?**
    It has four parameters `(err, req, res, next)`. It runs when something calls `next(err)` or, in
    Express 5, when an async handler throws or rejects.

69. **What does `async/await` do?**
    `async` functions return a promise; `await` pauses that function until a promise settles,
    without blocking the thread, and lets you write asynchronous code like synchronous code with
    `try/catch` for errors (see `request()` in `api.js`).

70. **What is a Promise and what does `Promise.all` do?**
    An object representing a future value: pending, then fulfilled or rejected. `.then` chains work
    after it. `Promise.all` waits for several promises in parallel; the concurrency test uses it to
    send 10 upvotes at once.

71. **What is REST? Map our endpoints to HTTP methods.**
    Resources identified by URLs, manipulated with standard methods, stateless requests,
    representations as JSON. GET reads (`/api/issues`, `/api/stats`), POST creates (`/api/issues`,
    comments, register, login), PATCH partially updates (`/status`), DELETE removes. Our requests
    are stateless too: each one carries its own token.

72. **Which status codes does the API use and why?**
    200 OK, 201 Created (new issue, comment or account), 204 No Content (delete, logout), 400 Bad
    Request (validation, bad JSON, bad file), 401 Unauthorized (not signed in, or wrong login), 403
    Forbidden (resident on a staff route), 404 Not Found, 409 Conflict (email already used), 413
    Payload Too Large, 500 Internal Server Error.

73. **PUT vs PATCH?**
    PUT replaces the whole resource; PATCH changes part of it. Changing only the status is a
    partial update, so PATCH.

74. **What is JSON and how is it used here?**
    A text format for data (objects, arrays, strings, numbers, booleans, null). The API sends
    `res.json(...)`, the client reads `response.json()`, the data files are JSON, and
    localStorage values are stored with `JSON.stringify`.

75. **Why does `fetch` not throw on a 404 or 500?**
    `fetch` rejects only on network failure. HTTP errors still resolve; you must check
    `response.ok`. Our `request()` does that and throws an `Error` with the server's message,
    `status` and `details`.

76. **What is `FormData` and why not JSON for the report?**
    `FormData` builds a `multipart/form-data` body that can contain files. JSON cannot carry a
    binary file directly. The browser sets the `Content-Type` with the boundary automatically.

77. **What is `dotenv` for, and why is `.env` not in git?**
    It loads `KEY=value` pairs from `.env` into `process.env`. Machine-specific settings (today only
    the port) stay out of the source code, and any future secrets would never reach the repository;
    `.env.example` documents which variables exist.

### Maps and location

78. **Why Leaflet and react-leaflet if they were not in class?**
    A map from scratch is far too much work, and the alternatives (Google Maps) need an account and
    a billing key. Leaflet is small, open source and free, and react-leaflet only wraps it in React
    components, so the code stays the same style as the rest of the app (`MapContainer`,
    `TileLayer`, `Marker`). They are the only additions beyond the course stack, and we say so in
    the README.

79. **What is a tile layer?**
    A map is not one big image. It is cut into small square pictures (tiles) per zoom level. A
    `TileLayer` has a URL template (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) and Leaflet
    requests only the squares that are on screen, filling in zoom `z` and column `x` / row `y`.
    The tiles are data from OpenStreetMap, shown with the required attribution link.

80. **What happens without an internet connection?**
    The tiles cannot load, so the map area stays grey, and markers float on empty ground. The rest
    of the app works, because the issue data comes from our own server. The Browse list below the
    map shows every report, so the demo has a fallback.

81. **How is the map accessible?**
    The map is never the only way to do something: the pin is optional, the Browse list has every
    report (a "Skip map, go to the list" link jumps past the map), and each page repeats the location
    as text (district, address, coordinates). The map container has `role="region"` and an
    `aria-label`. Markers carry a text `title`, show the status by colour **and** the category by a
    letter, and a legend explains them in words. Keyboard users pan with the arrow keys and press the
    "Place pin at map centre" button. Honest limit: moving around many markers by keyboard is still
    clumsy, which is why the list exists.

82. **Why `L.divIcon` instead of the default marker?**
    The default icon is an image whose file path is wrong after Vite bundles the app, so the
    marker appears broken. A `divIcon` is HTML that we style with Tailwind, so there is no image
    path to break, and we can put a letter and a status colour in it.

83. **Why store district ids and not labels?**
    Ids (`novo-sarajevo`) are stable, ASCII and safe in URLs; the server validates them against a
    fixed list so bad values are rejected with a 400; labels can change or be translated without
    migrating data. The UI converts id to label with `districtLabel`. We also let search match the
    label so users can type what they see.

84. **How is the pin validated, and why on the server too?**
    Both coordinates or none; both numbers; inside the Sarajevo box (latitude 43.78 to 43.92,
    longitude 18.20 to 18.50). The client checks the same rules for fast feedback, but anyone can
    call the API directly, so the server is the real check, and it answers `400` with
    `details.location`. For multipart the values arrive as text, so the server runs `Number()`
    first; text that is not a number becomes `NaN` and fails the range check.

85. **How does a click on the map become a pin?**
    `useMapEvents({ click })` registers a Leaflet click handler. It must be called from a component
    rendered *inside* `MapContainer` (it needs the map from React context), so we use a tiny
    component `PlacePinOnClick` that returns `null`. The handler rounds the `latlng` and passes
    `{ lat, lng }` to the form state; a `Marker` then renders at that position.

86. **Why is `maxBounds` set on the map?**
    So the map cannot be dragged away from Sarajevo (`maxBoundsViscosity={1}` makes the edge hard),
    which fits the server rule that pins must be inside the city box. The bounds are the validation
    box padded a little so pins near the edge are not stuck against the border.

### Accessibility / WCAG

87. **What is WCAG and which level do you aim for?**
    The Web Content Accessibility Guidelines, organised around four principles: Perceivable,
    Operable, Understandable, Robust. We aim for level AA (for example a 4.5:1 text contrast ratio).

88. **What contrast ratios does the v6 look have?**
    Ink text 17.7:1 on white, muted gray 7.6:1 on white and 7.2:1 on the paper background, red links
    6.0:1, white on the red button 6.0:1 (9.4:1 on the darker red). All above the 4.5:1 AA minimum.
    The light border colour `rule` is never used for text.

89. **What do the High contrast and Larger text modes do?**
    Two toggle buttons (`aria-pressed`) add `hc` and `text-lg-mode` to `<html>`. Larger text sets the
    root font size to 125%, so every rem-based size grows. High contrast makes text black on white,
    borders 2px black, the red darker, every link underlined and the focus ring a thick black ring.
    Both are saved in `localStorage` and work in both portals.

90. **What do `aria-live`, `role="alert"` and `role="status"` do?**
    They mark regions whose changes screen readers announce. `polite` waits for a pause (result
    count, "Comment posted", "… is now In progress"), `alert` interrupts immediately (errors),
    `status` is a polite live region for loading messages.

91. **What are `aria-invalid` and `aria-describedby`?**
    `aria-invalid="true"` tells assistive tech the field's value is wrong; `aria-describedby`
    points to the ids of the hint and error text so they are read together with the label.

92. **Why `tabIndex={-1}` on `<main>` and the error summary?**
    It makes an element focusable by script (`.focus()`) without adding it to the Tab order. `0`
    would add it to the Tab order (used on the scrollable Needs action table region, so keyboard
    users can scroll it).

93. **What is the first rule of ARIA?**
    Prefer native HTML elements (`<button>`, `<label>`, `<input type="radio">`) over ARIA roles on
    divs, because they already have keyboard behaviour and semantics. That is why the category
    cards are real radios and the user menu is a button with a plain list of links, not an ARIA menu.

94. **Why is the header not sticky?**
    A sticky header can cover the element that has keyboard focus, especially on phones or with
    larger text (WCAG 2.4.11, Focus Not Obscured). So both layouts scroll their header away.

95. **How do you support users who dislike animation?**
    The `prefers-reduced-motion: reduce` media query in `index.css` shortens animations and
    transitions; the loading spinner only spins with `motion-safe:animate-spin`.

### Tooling, CI and the v3 features

96. **What is the haversine formula and why not just subtract coordinates?**
    Degrees of latitude and longitude are angles, and a degree of longitude covers fewer metres
    the further you are from the equator. Haversine turns two latitude/longitude pairs into the
    distance along the Earth's surface (treated as a sphere). It is accurate enough for a few
    hundred metres.

97. **What is debouncing and where do you use it?**
    Waiting until events stop before acting. On the report page the nearby request is sent 400 ms
    after the pin stops moving, so dragging the pin does not send a request per movement. It is a
    `setTimeout` that the effect cleanup cancels with `clearTimeout`.

98. **What can go wrong if a slow answer arrives late, and how do you prevent it?**
    The answer for an old pin could overwrite the list for the new pin. The effect cleanup sets a
    `cancelled` flag and the code ignores answers while it is set (`useFetch` does the same with
    `ignore`).

99. **Why does the status PATCH accept both JSON and multipart?**
    JSON is enough for status and note, but a file needs `multipart/form-data`. multer only parses
    multipart bodies, so one route serves both. `afterPhoto` is refused unless the status is
    `resolved`.

100. **Why are the display settings classes on `<html>` instead of React state passed to every component?**
     CSS can then restyle the whole app from one place (`html.hc`, a larger root font size for
     `rem`), without touching each component. React only has to toggle two class names.

101. **Why `useLayoutEffect` there?**
     It runs before the browser paints. With `useEffect` the page could paint once with the default
     look and then jump to the saved settings, which is a visible flash.

102. **What does `npm ci` do and how is it different from `npm install`?**
     `npm ci` installs exactly the versions in `package-lock.json` into a clean `node_modules` and
     fails if the lock file does not match `package.json`. It is deterministic, which is what CI
     needs. `npm install` may update the lock file.

103. **What does your CI pipeline check and why does it matter?**
     On every push and pull request it installs dependencies, runs ESLint, runs the API tests and
     builds the client. It proves the project works on a clean machine, not only on ours, and the
     badge in the README shows the result.

104. **Why is `react/prop-types` switched off in the ESLint config?**
     The project is plain JavaScript without PropTypes, so the rule would flag every component.
     (TypeScript or PropTypes would be the way to check props if the project grew.)
