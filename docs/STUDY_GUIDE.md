# CityFix Study Guide

For the oral exam. Every team member should be able to explain every section. File paths are
relative to the project root. When in doubt, open the file: the comments explain the *why*.

---

## 1. The big picture in 5 sentences

1. CityFix is a React single-page app (`client/`) plus an Express REST API (`server/`) that lets
   residents of Sarajevo report city problems (optionally with a pin on a map), get a tracking
   code, and follow the fix in public.
2. The React app never talks to the server directly from components: every request goes through
   `client/src/api.js`, which calls `fetch('/api/...')`.
3. In development Vite runs the client on port 5180 and proxies `/api` and `/uploads` to Express on
   port 4000; in production Express serves the built client itself.
4. Express routes validate input (`validation.js`), then read or change data through `store.js`,
   which keeps all issues in one JSON file (`server/data/db.json`) and serialises writes with a
   promise queue.
5. Accessibility is part of the social message, so the UI uses semantic HTML, labelled forms with
   announced errors, focus management, and never shows status by colour alone.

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
   `multipart/form-data; boundary=...` itself.
4. **Proxy** (`client/vite.config.js`): the browser sends `POST /api/issues` to
   `localhost:5180`; Vite forwards it to `localhost:4000`. To the browser it is same-origin.
5. **Express middleware** (`server/src/app.js`): `cors()` adds headers, `express.json()` skips the
   body (it is not JSON), and the request reaches `issuesRouter` mounted at `/api/issues`.
6. **multer** (`server/src/photos.js`): the route is `issuesRouter.post('/', uploadPhoto, async
   ...)`. `uploadPhoto` parses the multipart body: text fields go to `req.body`, the photo to
   `req.file` **in memory** (`memoryStorage`). `fileFilter` rejects types other than JPEG/PNG/WebP
   with a `ValidationError`; `limits.fileSize` (3 MB) makes multer throw a `MulterError`
   (`LIMIT_FILE_SIZE`). Both end up in the error handler as 400.
7. **Server validation** (`server/src/validation.js`): `parseIssueInput(req.body)` trims every
   field, checks lengths, the category, the district id and the optional pin (4.12), and throws one `ValidationError` listing *all* invalid
   fields. Express 5 catches the thrown error and calls the error handler → `400 { error:
   'Validation failed', details }`.
8. **Save the photo** (`photos.js` `savePhoto`): only now is the buffer written to
   `server/uploads/<randomUUID>.<ext>`; it returns the public URL `/uploads/<file>`.
9. **Store** (`server/src/store.js`): `updateIssues(change)` waits for previous writes, reads the
   array, the callback pushes a new issue (`randomUUID()` id, `createTrackingCode`, status `open`,
   one history entry "Reported"), then writes the file (temp file + rename) and resolves with the
   new issue.
10. **Response**: `res.status(201).json(issue)`.
11. **Back in the client**: `request()` parses the JSON; `response.ok` is true. `ReportPage` adds
    `{ id, trackingCode, title, createdAt }` to "My reports" with `useStoredState` (localStorage)
    and sets `createdIssue`. The component now renders `ReportSuccess`, which focuses its `h1`
    and shows the code in a `TrackingTicket` with a `CopyButton`.
12. **If the server rejects it**: `api.js` throws an `Error` with `status` and `details`; the
    `catch` in `handleSubmit` calls `setErrors(err.details)` so server messages appear next to the
    fields just like client ones. Other failures (server down) show an `ErrorMessage`.

### 2.2 Admin status change

1. `pages/AdminPage.jsx` stores the token with `useStoredState(..., window.sessionStorage)`. With
   a token it renders `IssueTable`, which loads all issues with `useFetch`.
2. Each row is `components/AdminIssueRow.jsx` with its own local state (`status`, `note`, `busy`).
3. "Save" calls `updateIssueStatus(id, { status, note }, token)` → `PATCH
   /api/issues/:id/status` with JSON body and header `x-admin-token`.
4. Server: `issuesRouter.patch('/:id/status', requireAdmin, handler)`. `requireAdmin` compares the
   header with `ADMIN_TOKEN` from `.env`; mismatch → `401` and the handler never runs.
5. `parseStatusChange` checks the status is one of the four and the note is at most 200 chars
   (empty note becomes "Status updated").
6. `updateIssues` sets `status`, `updatedAt` and pushes `{ status, note, at }` onto `history`.
   Response: 200 with the full updated issue.
7. Client: `onUpdated(updated)` replaces that issue in the table state with `map`, and a polite
   live region announces "Status of ... saved as ...". On 401, `handleUnauthorized` clears the
   token (back to the sign-in form) and shows a notice.
8. The public pages (`/issues/:id`, `/track`) show the new entry in `StatusTimeline` on their next
   load.

### 2.3 Filters synced to the URL (`/issues`)

1. `pages/IssuesPage.jsx` reads the filters from the URL with `useSearchParams()`; the URL is the
   single source of truth, not component state.
2. `useFetch(() => getIssues(filters), [queryString])` re-runs whenever the query string changes.
3. `components/IssueFilters.jsx`: dropdowns (category, status, sort and the district id) call `onChange({ ... })` immediately; the
   search text input is local state and applies only on submit, so the list does not reload on
   every keystroke. The map above the list shows the same filtered reports; while new filters
   load it stays mounted with the old data (`useFetch` keeps `data`), so it is not rebuilt.
4. `updateParams` copies the current params, sets or deletes keys, and calls
   `setSearchParams(next, { replace: true })`: the URL changes without adding a history entry per
   tweak.
5. `getIssues` in `api.js` builds `?category=...&status=...` with `URLSearchParams`, skipping
   empty values. The server's `parseListQuery` validates them and the route filters and sorts the
   array.
6. Benefits: bookmarkable and shareable URLs, the Back button works, the home page category
   cards can link straight to `/issues?category=road`. A `useEffect` in `IssueFilters` copies URL
   values back into the search input when the URL changes (Clear button, Back button).
7. The result count is in an `aria-live="polite"` paragraph so screen readers hear "3 reports
   found" after each change.

---

## 3. Every file

### Root
- `package.json`: root scripts. `dev` uses `concurrently` to run `server` and `client` dev
  scripts; `install:all`, `seed`, `test`, `build`, `start` forward to the sub-projects with
  `npm --prefix`. `engines.node >= 22`.
- `SPEC.md`: the specification (domain, API, pages, accessibility rules).
- `.github/workflows/ci.yml`: the CI workflow (see 4.17).
- `.gitignore`: ignores `node_modules`, `dist`, `.env`, `server/data/db.json`, uploaded photos.

### Server (`server/`)
- `package.json`: `"type": "module"` (ES modules: `import`/`export`). Scripts: `dev` (`node
  --watch` restarts on file changes), `start`, `seed`, `test` (`node --test "test/*.test.js"`).
- `eslint.config.js`: ESLint flat config for the server (recommended rules, Node globals). The `lint` script checks `src`, `scripts` and `test`.
- `src/geo.js`: `distanceInMetres(from, to)`, the haversine formula (see 4.13).
- `.env.example`: template for `.env` (`PORT=4000`, `ADMIN_TOKEN=change-me`). The real `.env`
  is git-ignored so secrets never reach the repository.
- `src/index.js`: entry point. Warns if no admin token, then `createApp().listen(PORT)`.
- `src/app.js`: builds the Express app and returns it *without* listening, so tests can use it
  with supertest. Defines the middleware order (see 4.7).
- `src/config.js`: loads `server/.env` with dotenv (absolute path, so it works from any folder),
  exports `PORT`, `ADMIN_TOKEN`, file paths and `MAX_PHOTO_BYTES`. `DB_FILE` and `UPLOADS_DIR` can
  be overridden by environment variables for tests.
- `src/constants.js`: allowed categories, statuses, sort options, the six `DISTRICTS` (`id` +
  `label`), `SARAJEVO_BOUNDS` and text length limits.
- `src/validation.js`: `ValidationError` class plus `parseIssueInput`, `parseCommentInput`,
  `parseStatusChange`, `parseListQuery`. Each trims strings, collects *all* errors, throws once,
  and returns cleaned values. `parseIssueInput` also checks the district id and the optional map
  pin (`parseLocation`, see 4.12).
- `src/store.js`: the only module that touches `db.json`. `readIssues`, `updateIssues` (promise
  queue), `resetToSeed` (writes the seed with dates shifted by `shiftSeedDates` so the newest
  event is two hours ago: one offset for every date, so the order and gaps stay the same).
- `src/photos.js`: multer configuration (`uploadPhoto`), `savePhoto`, `deletePhoto`.
- `src/trackingCode.js`: generates `CF-` + 6 random characters from A–Z0–9 with
  `crypto.randomInt`, repeating until the code is unused.
- `src/routes/issues.js`: all `/api/issues` endpoints (list, track, get, create, upvote,
  comment, status, delete). `/track/:code` is declared before `/:id` so "track" is not read as an
  id.
- `src/routes/stats.js`: `computeStats(issues)` (counts per status and category, resolution
  rate, top 5 districts by id) and `GET /api/stats`.
- `src/middleware/requireAdmin.js`: 401 unless `x-admin-token` equals `ADMIN_TOKEN`; refuses
  everything if no token is configured.
- `src/middleware/errorHandler.js`: `notFound` (JSON 404) and `errorHandler` (400 for
  validation and multer errors, the original 4xx for Express client errors such as bad JSON, 500
  otherwise with the stack logged only on the server).
- `data/seed.json`: 18 demo issues (examples, not real reports) at real Sarajevo places, across all categories,
  statuses and the six districts; 15 have a map pin, 3 have none on purpose.
- `data/db.json`: the live database (git-ignored, created from the seed).
- `scripts/seed.js`: calls `resetToSeed()` (seed with dates moved up to today, written over db). Uses top-level `await` (allowed
  in ES modules).
- `uploads/.gitkeep`: keeps the empty folder in git.
- `test/helpers.js`: `setupTestServer()` creates a temp folder, sets `DB_FILE`, `UPLOADS_DIR`,
  `ADMIN_TOKEN` *before* importing the app (config is read once at import time), returns the app
  and helpers. `validIssue` is a valid body.
- `test/issues.test.js`, `test/admin.test.js`, `test/stats.test.js`: 55 tests in total,
  using `describe`/`it` from `node:test`, `assert/strict`, and `supertest` requests.

### Client (`client/`)
- `package.json`: React, React DOM, React Router, **leaflet and react-leaflet** (the only
  additions beyond the course stack); dev dependencies Vite, the React plugin,
  Tailwind, PostCSS, Autoprefixer.
- `eslint.config.js`: ESLint flat config for the client: recommended rules, React and react-hooks plugins, browser globals; `react/prop-types` is off (plain JS).
- `index.html`: the single HTML page with `<div id="root">` and `lang="en"`; Vite injects the
  bundle. Body classes set the paper background and ink text colour.
- `vite.config.js`: React plugin, port 5180, proxy for `/api` and `/uploads` to :4000.
- `tailwind.config.js`: `content` globs (which files Tailwind scans for class names) and the
  design tokens of the v4 "Swiss + Broadsheet" look: colours `paper`, `ink`, `muted`, `rule` and
  one signal colour `signal` (Sarajevo tram red, with `signal-dark`), the system font stacks
  (`sans` = Helvetica Neue/Arial, `serif` = Georgia/Times), `tracking-label` and a 2px `rounded`.
- `postcss.config.js`: runs Tailwind and Autoprefixer on the CSS.
- `public/favicon.svg`: tab icon.
- `src/main.jsx`: creates the React root, wraps `<App>` in `StrictMode` and `BrowserRouter`.
- `src/App.jsx`: route table. All routes are nested in a layout route (`<Layout />`), `*` is the
  404 page.
- `src/api.js`: one `request()` helper (network error message, 204 handling, JSON parsing,
  `Error` with `status` and `details`) and one exported function per endpoint.
- `src/constants.js`: categories with labels and hints, statuses with Tailwind classes, sort
  options, the six districts (id + label, same as the server), Sarajevo bounds and map
  centre/zoom, limits, photo types, storage keys. `districtLabel(id)` turns an id into the name. Class names are written out in
  full so Tailwind's scanner finds them.
- `src/validation.js`: client copy of the rules with friendlier messages; `validateReport`,
  `validateComment`.
- `src/format.js`: `timeAgo` ("3 days ago") with `Intl.RelativeTimeFormat`, `formatDate`,
  `formatPercent`.
- `src/mapIcons.js`: `issueIcon(issue)` and `pinIcon`, the map markers made with `L.divIcon`.
- `src/index.css`: Tailwind directives, global `:focus-visible` ring, component classes (`.btn`,
  `.input`, `.card`, `.micro` small uppercase label, `.link`) made with `@apply`, the high-contrast
  and larger-text rules, reduced-motion rule.

Hooks (`src/hooks/`)
- `useFetch.js`: runs an async loader, tracks `data`, `error`, `loading`; re-runs when `deps`
  change; `reload()` and `setData` for local updates.
- `useStoredState.js`: `useState` mirrored to `localStorage` (or `sessionStorage`) as JSON.
- `useDisplaySettings.js`: reads and saves the two display options (`cityfix.display`) and toggles the classes `hc` and `text-lg-mode` on `<html>` in a `useLayoutEffect`.
- `useDocumentTitle.js`: sets `document.title` to "Page | CityFix".

Pages (`src/pages/`)
- `HomePage.jsx`: hero, live numbers (`getStats`), the "Reports across Sarajevo" map of all
  reports (`getIssues` + `IssuesMap`), "How it works", category links.
- `ReportPage.jsx`: the report form (district dropdown, optional map pin) and the success screen
  (see 2.1).
- `IssuesPage.jsx`: URL-synced filters, the "Skip map, go to the list" link, `IssuesMap` and
  the card grid below it (see 2.3).
- `IssueDetailPage.jsx`: one issue (`useParams` for the id), photo, facts, small static map when
  the issue has a pin, comments, upvote, timeline; special message for 404.
- `TrackPage.jsx`: lookup by code (plain `useState` + async handler, no `useFetch` because it
  runs on submit, not on mount) and "My reports".
- `DashboardPage.jsx`: key numbers in a `<dl>`, bar panels, top districts list (district labels).
- `AdminPage.jsx`: token form, issue table, 401 handling (see 2.2).
- `NotFoundPage.jsx`: 404 with links home.

Components (`src/components/`)
- `Layout.jsx`: skip link, header with `NavLink`s, `<main>` with `<Outlet />`, footer; moves
  focus on route change.
- `PageHeader.jsx`: the page's single `h1` plus intro text.
- `TextField.jsx`: label + hint + input/textarea + error, wired with `aria-describedby` and
  `aria-invalid`; also exports `FieldError`.
- `CategoryPicker.jsx`: radio cards in a `fieldset`/`legend`.
- `PhotoField.jsx`: file input, preview with object URL (revoked in the effect cleanup), remove
  button.
- `ErrorSummary.jsx`: list of all errors with links to fields; `forwardRef` so the page can
  focus it.
- `ReportSuccess.jsx`: thank-you screen, focuses its heading.
- `TrackingTicket.jsx`: the code in a boxed "ticket stub" with a dashed tear-off line and a copy button.
- `CopyButton.jsx`: `navigator.clipboard.writeText`, live-region confirmation, fallback message.
- `IssueCard.jsx`: one row of the Browse list (rows split by hairline rules); whole row clickable via `::after`.
- `PageHeader.jsx`: the one `<h1>` of a Swiss page, with the page's number ("01" Report… "05" Admin) in the left grid column.
- `SectionHeading.jsx`: an `<h2>` sitting on a hairline rule.
- `Kicker.jsx`: the small red uppercase line above a newspaper headline (Home, Issue detail).
- `IssueFilters.jsx`: the filter form (`role="search"`), district dropdown built from `DISTRICTS`.
- `CityMap.jsx`: the one shared map (OpenStreetMap tiles, kept inside Sarajevo); see 4.12.
- `LocationPicker.jsx`: the optional pin picker on the report form (click + keyboard button).
- `IssuesMap.jsx`: the reports map on Home and Browse: markers, popups, legend, "N reports have
  no pin" line.
- `NearbyReports.jsx`: the "Already reported near this spot" panel on the report form (debounced request, stale-answer guard, "Me too" via `UpvoteButton`).
- `DisplaySettings.jsx`: the two header toggle buttons (High contrast, Larger text) with `aria-pressed`.
- `StatusBadge.jsx`: icon + word + colour for a status.
- `CategoryTag.jsx`: icon + category label.
- `StatusTimeline.jsx`: history as an ordered list (`<ol>`) with icons on a vertical line.
- `UpvoteButton.jsx`: "Me too" button, remembers voted ids in localStorage.
- `CommentSection.jsx`: comment list and form with validation and live status.
- `MyReportsList.jsx`: reports saved in this browser.
- `AdminIssueRow.jsx`: one table row with status select, note input, save and delete.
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
  `[queryString]` on the browse page, `[]` for "load once"). When one changes, React runs the
  cleanup of the previous effect, then the effect again.
- **Race condition**: if you change a filter quickly, request A (old) might answer after request B
  (new). The cleanup sets `ignore = true` for A's closure, so A's late result is thrown away.
  The same flag avoids setting state after the user left the page.
- `reload` increments `reloadCount`, which is in the dependency list, forcing a re-run ("Try
  again" buttons).
- `setData` is returned so a page can update the result without refetching (the detail page adds
  a comment or new upvote count; the admin table replaces or removes a row).
- In development `StrictMode` runs effects twice (mount, cleanup, mount) to expose bugs; the
  ignore flag makes that harmless.

### 4.2 `store.js`: promise write queue and temp-file rename
- **Problem**: two requests (e.g. two upvotes) both read the file, both add 1, both write. One
  update is lost (read-modify-write race). Node is single-threaded, but `await readFile` yields to
  the event loop, so another request can run between the read and the write.
- **Queue**: `let queue = Promise.resolve()`. Each `updateIssues(change)` does `queue.then(async
  () => { read; change(issues); save; })`, so it starts only after the previous update finished.
  Updates run one after another. `queue = result.catch(() => {})` keeps the chain alive if one
  update fails; the caller still gets the rejection through `result`. A test sends 10 upvotes at
  once and checks all 10 count.
- **Temp file + rename**: `saveIssues` writes `db.json.tmp`, then `rename`s it over `db.json`. A
  rename on the same disk is atomic, so a reader (GET requests are *not* queued) or a crash
  mid-write never sees half a JSON file.
- `readIssues` creates `db.json` from `seed.json` if it does not exist (`ENOENT`).
- Limitation: works for one Node process only; the whole file is read and written each time.

### 4.3 Focus management on route change (`Layout.jsx`)
- In a SPA, clicking a link does not reload the page, so screen readers do not announce a new page
  and keyboard focus stays on the clicked link in the header.
- A `useEffect` on `pathname` scrolls to the top and focuses `<main>` (it has `tabIndex={-1}` so
  it can receive focus from script but is not in the Tab order). A ref (`previousPath`) skips the
  first render, so the initial page load behaves normally.
- Only the *pathname* is watched, so changing filters (query string) does not steal focus.
- Together with `useDocumentTitle` (a unique tab title per page) this mimics a normal page load.
- `ReportSuccess` and the error summary do the same on a smaller scale: they focus the element
  the user needs to hear next.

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

### 4.6 The v4 look: "Swiss + Broadsheet" (SPEC.md)
- Two styles, one set of tokens (`tailwind.config.js`). **Swiss** pages (Report, Browse, Track,
  Dashboard, Admin, 404, header and footer): a 12-column grid (`md:grid-cols-12`, the content
  starts at `md:col-start-3`), black hairline rules instead of boxes and shadows, flush-left bold
  sans-serif headings, big page numbers. **Broadsheet** pages (Home, Issue detail): serif
  headlines, a masthead with a date line, red kickers, a byline, captioned figures and double
  rules (`border-double`), like a newspaper.
- One signal colour, Sarajevo tram red `#C4161C`: 5.5:1 on the paper colour and white text on it
  6.0:1, so it passes WCAG AA for normal text. Status colours are separate (sky, amber, emerald,
  slate) and always come with an icon and a word.
- No web fonts: the demo must work offline, so the font stacks use fonts already on the computer.
- The tracking code box is a `border-2` div; its dashed tear-off line is a `border-t-2
  border-dashed` div marked `aria-hidden`.

### 4.7 Express 5: async errors and middleware order
- In Express 4, an error thrown in an `async` handler became an unhandled promise rejection; you
  needed `try/catch` and `next(err)` in every route. **Express 5** catches rejected promises from
  handlers and calls `next(err)` automatically. That is why routes simply `throw` (via
  `parseIssueInput` etc.) and why there is no try/catch in `routes/issues.js`.
- The error handler is recognised by its **four** parameters `(error, req, res, next)`, which is
  why the unused `next` must stay.
- Order in `app.js` matters, because Express runs middleware top to bottom:
  1. `cors()`  2. `express.json()` (parses JSON bodies into `req.body`)  3. `express.static` for
  `/uploads`  4. `/api/health`, `/api/issues`, `/api/stats`  5. `notFound` for remaining `/api`
  and `/uploads` paths (so they get JSON, never the React page)  6. (production only) static
  client files and the catch-all `'/{*path}'` returning `index.html`  7. `notFound`  8.
  `errorHandler` last.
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
- `cors()` stays so the API can be called from other origins (for example a separate frontend
  host). Note that `cors()` with no options allows every origin.

### 4.10 `sessionStorage` vs `localStorage`
- Both are key/value string stores per origin, synchronous, about 5 MB, readable by any script on
  the page. Values are stored as strings, so `useStoredState` uses `JSON.stringify`/`JSON.parse`
  and wraps access in `try/catch` (private mode or full storage).
- `localStorage` persists until cleared: used for "My reports" (`cityfix.myReports`) and voted
  ids (`cityfix.upvoted`), which should survive a reload.
- `sessionStorage` lives only as long as the tab: used for the admin token
  (`cityfix.adminToken`), so it is forgotten when the tab closes, which reduces the risk on a
  shared computer.
- Neither is secure against XSS; React escapes text output, which helps. A real app would use an
  HttpOnly cookie session.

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

**Home map, Browse map and detail map.** The map is never hidden behind a toggle: Home shows every
report with a pin under the hero, and Browse shows the filtered reports above the list, with a
"Skip map, go to the list" link before it (it jumps to the list heading, which has
`tabIndex={-1}` so it can take focus). Height is `h-[300px] md:h-[420px]`. `IssuesMap` filters the issues that have a `location` and draws a `Marker` with a `Popup`
(title, status badge, link to the detail page) for each; the list is the accessible alternative.
`IssueDetailPage` shows a small non-interactive map (zoom 16) only when the issue has a location.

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
The admin status route has to accept two kinds of body. Without a file, the client sends JSON
(`Content-Type: application/json`). With an after photo it sends `multipart/form-data`, built
with `FormData`, because a file cannot be put into JSON. On the server, multer only parses
multipart bodies and leaves JSON alone, so one route handles both. The server accepts
`afterPhoto` only when the new status is `resolved`; a new after photo replaces the old file,
which is deleted. The detail page shows the "Before" and "After" photos side by side.

### 4.16 Display settings: html classes and `useLayoutEffect`
High contrast and larger text are saved in `localStorage` as `cityfix.display`. The hook
`useDisplaySettings` toggles the classes `hc` and `text-lg-mode` on `<html>`, and `index.css`
styles everything from those classes (for example a bigger root font size, so every `rem` size
grows). It uses `useLayoutEffect` instead of `useEffect` because it runs before the browser paints,
so the first frame already has the right look and nothing flashes. The buttons use `aria-pressed`
so screen readers announce on/off, and a tick shows the state without relying on colour.

### 4.17 What lint and CI do
ESLint reads the code without running it and reports likely mistakes: unused variables, missing
`key` props, hooks used wrongly. It has one config file per project (`eslint.config.js`, the
"flat config" of ESLint 9). `npm run lint` at the root runs both. The workflow
`.github/workflows/ci.yml` runs on every push and pull request on a clean Ubuntu machine: it
installs Node 22, runs `npm ci` (installs exactly what the lock files say) in the root, server and
client, then `npm run lint`, `npm test` and `npm run build`. If any step fails, the badge in the
README turns red, so a broken change is noticed before it is merged.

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
   In `server/data/db.json`, read and written only through `store.js`. No installation, easy to
   inspect, reliable for a demo. Limitation: single process, whole file rewritten on every change.

4. **How do you prevent two requests from corrupting the file?**
   `updateIssues` chains every write on a promise queue so read-modify-write cycles run one at a
   time, and `saveIssues` writes to a temp file and renames it (atomic). A test fires 10
   simultaneous upvotes and checks all 10 are counted.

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

8. **How does admin authentication work and what are its weaknesses?**
   `requireAdmin` compares the `x-admin-token` header with `ADMIN_TOKEN` from `.env` and returns
   401 otherwise. One shared secret, no individual accounts or audit trail, plain string comparison;
   needs HTTPS in production. The client keeps it in `sessionStorage`.

9. **Can someone upvote many times?**
   Yes, technically. The "once per browser" rule is enforced only on the client (voted ids in
   localStorage). The server accepts every upvote request. We chose simplicity and say so openly;
   a real version would need accounts or rate limiting.

10. **How are tracking codes generated and kept unique?**
    `createTrackingCode` builds `CF-` plus 6 characters picked with `crypto.randomInt` from A–Z and
    0–9, and repeats while the code is already in the set of existing codes. It runs inside
    `updateIssues`, so no other write can add the same code at the same time.

11. **Why is `/track/:code` declared before `/:id`?**
    Express tries routes in the order they are registered, and a parameter like `:id` matches
    any single path segment. The general rule is: declare specific paths before parameter routes
    that could swallow them. (Honest detail: `/:id` matches only one segment, so
    `/track/CF-ABC123` with two segments could not match it anyway; the order is defensive and
    documents the intent.)

12. **What does `app.js` export and why is it separate from `index.js`?**
    `createApp()` returns the configured app without calling `listen`. Tests pass it to
    supertest, which handles the port itself; `index.js` is the only place that starts the server.

13. **How do the tests avoid touching real data?**
    `helpers.js` creates a temp folder and sets `DB_FILE`, `UPLOADS_DIR` and `ADMIN_TOKEN` before
    importing the app; `beforeEach` resets the test database from the seed; `after` deletes the
    folder.

14. **How does the browse page keep filters in the URL?**
    `useSearchParams` reads them; changing a filter calls `setSearchParams(next, { replace: true
    })`; `useFetch` depends on the query string, so the list reloads. Links can be shared and
    bookmarked.

15. **What does `useFetch` return and why the `ignore` flag?**
    `{ data, setData, error, loading, reload }`. The cleanup sets `ignore = true` so a response
    from an outdated request (inputs changed or page left) cannot overwrite newer state.

16. **Why is there a Vite proxy?**
    So the browser calls `/api/...` on its own origin (5180) and Vite forwards to Express (4000).
    No CORS issues in development, and the same relative URLs work in production.

17. **What happens in production?**
    `npm run build` creates `client/dist`; `npm start` runs Express, which serves the API, uploads
    and the static client, and returns `index.html` for other GET paths so React Router can
    render `/issues/123` on a full page load.

18. **How do you show status without relying on colour?**
    `StatusBadge` combines colour, an icon (`StatusIcon`) and the text label. Timeline entries also
    show the label as text.

19. **What accessibility features can you demonstrate?**
    Skip link, visible focus ring, keyboard-only use, focus moved to `<main>` on navigation, unique
    page titles, labelled fields with `aria-describedby`/`aria-invalid`, focused error summary with
    `role="alert"`, live regions for results and confirmations, alt text, reduced motion, rem units.

20. **Why is the "My reports" list stored in the browser?**
    There are no accounts. Saving `{ id, trackingCode, title, createdAt }` in localStorage lets a
    reporter find their reports again on the same device; the tracking code works anywhere.

21. **How is the dashboard chart made without a library?**
    `StatBar` renders a div with a hairline base and an inner coloured div whose `width` is `percent%`. The bar is
    `aria-hidden`; the count and percentage are printed as text.

### React

22. **What is the difference between props and state?**
    Props are inputs passed from a parent and read-only inside the component (e.g. `issue` in
    `IssueCard`). State is data a component owns and changes with its setter, causing a re-render
    (e.g. `values` in `ReportPage`).

23. **What is a controlled input?**
    An input whose `value` comes from React state and whose `onChange` updates that state, so React
    is the single source of truth. All text fields in `ReportPage` are controlled. The file input is
    the exception: its value cannot be set from script, only cleared.

24. **What does `useEffect` do and what is the dependency array?**
    It runs side effects (fetching, focusing, setting `document.title`) after render. It re-runs
    when a value in the dependency array changes; `[]` means once after mount. The returned function
    is the cleanup, run before the next effect and on unmount (e.g. `revokeObjectURL`,
    `ignore = true`).

25. **Why do lists need a `key`?**
    React uses keys to match list items between renders, so it updates, moves or removes the right
    element and keeps each item's state. We use stable ids (`issue.id`, `comment.id`), not the array
    index, where items can change order.

26. **What is a custom hook? Give examples from the project.**
    A function starting with `use` that calls other hooks to reuse stateful logic. `useFetch`
    (loading/error/data), `useStoredState` (state persisted to storage), `useDocumentTitle`.

27. **Rules of hooks?**
    Call hooks only at the top level of a component or custom hook (not in loops, conditions or
    nested functions), so React can match them by call order on every render.

28. **What is `useRef` used for here?**
    For DOM access without re-rendering: focusing `<main>`, the error summary and the success
    heading, clearing the file input; and in `Layout` to remember the previous path between renders.

29. **Why the functional form `setValues((current) => ...)`?**
    It always works on the latest state, even if several updates are queued in one event, instead of
    a possibly stale value captured in the closure.

30. **How does React Router work in this app?**
    `BrowserRouter` uses the History API; `<Routes>`/`<Route>` map paths to page components;
    `Layout` is a layout route that renders shared header/footer and an `<Outlet />` for the
    child page. `Link`/`NavLink` change the URL without a reload; `useParams` reads `:id`;
    `useSearchParams` reads the query string; `path="*"` is the 404.

31. **What does `StrictMode` do?**
    Development-only checks: it renders components and runs effects twice to reveal side effects
    that are not cleaned up. It has no effect in production builds.

### HTML, CSS, Tailwind

32. **Why use semantic elements like `<main>`, `<nav>`, `<article>`, `<dl>`?**
    They give meaning that browsers and assistive technology use (landmark navigation, list
    counts), improve SEO and need fewer ARIA attributes. Example: issue facts use `<dl>/<dt>/<dd>`,
    the timeline is an `<ol>` because order matters.

33. **What is Tailwind and how does a utility class work?**
    A CSS framework of single-purpose classes (`p-5` padding 1.25rem, `rounded-2xl`, `text-lg`).
    You compose them in `className`. At build time Tailwind scans the files listed in `content` and
    generates only the classes actually used.

34. **What do responsive prefixes like `sm:` and `lg:` mean?**
    Mobile-first breakpoints: unprefixed classes apply to all sizes, `sm:` from 640px, `md:` 768px,
    `lg:` 1024px up. Example: `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` is 1 column on phones, 2 on
    tablets, 3 on desktop.

35. **What are `@apply` and `@layer components` for?**
    `@apply` puts Tailwind utilities into a normal CSS class (`.btn-primary`), so repeated button
    styles are defined once. `@layer components` places them in Tailwind's component layer so
    utilities can still override them.

36. **What do `hover:`, `focus:`, `focus-visible:`, `peer-checked:`, `after:` and `motion-safe:`
    do?** State and pseudo-element variants: style on hover, on focus, on keyboard focus only, when a
    sibling `peer` input is checked, on the `::after` pseudo-element, and only when the user has not
    asked for reduced motion.

37. **Why rem instead of px?**
    rem is relative to the root font size, so if a user increases their browser's default text size
    the whole layout scales. Tailwind spacing and font sizes are rem-based.

38. **Flexbox vs Grid?**
    Flexbox lays out in one dimension (a row of buttons, `flex flex-wrap gap-3`); Grid in two (the
    card grid, the dashboard panels, `grid-cols-[1.4fr_1fr]` on the detail page).

39. **What is `position: relative` / `absolute` doing in the card?**
    An absolutely positioned element is placed relative to its nearest positioned ancestor. The
    `relative` card is that ancestor, so the link's `::after` with `inset-0` covers exactly the card.

### JavaScript, Node.js, Express

40. **What is the Node.js event loop?**
    Node runs JavaScript on one thread. Slow I/O (files, network) is handed to the system; when it
    finishes, its callback or promise continuation is queued and the event loop runs it. So one
    process serves many requests, as long as no code blocks the thread for long.

41. **CommonJS vs ES modules?**
    CommonJS uses `require`/`module.exports`; ES modules use `import`/`export`, are the JavaScript
    standard, and allow top-level `await`. We set `"type": "module"` in `server/package.json`.
    Without `__dirname` in ESM, `config.js` computes it with `fileURLToPath(import.meta.url)`.

42. **What is middleware in Express? Why does order matter?**
    A function `(req, res, next)` that can read/modify the request, end the response, or call
    `next()` to continue. Express runs them in registration order: body parsing must run before
    routes that read `req.body`, routes before the 404 handler, and the error handler last.

43. **How does Express know a function is an error handler?**
    It has four parameters `(err, req, res, next)`. It runs when something calls `next(err)` or, in
    Express 5, when an async handler throws or rejects.

44. **What does `async/await` do?**
    `async` functions return a promise; `await` pauses that function until a promise settles,
    without blocking the thread, and lets you write asynchronous code like synchronous code with
    `try/catch` for errors (see `request()` in `api.js`).

45. **What is a Promise and what does `Promise.all` do?**
    An object representing a future value: pending, then fulfilled or rejected. `.then` chains work
    after it. `Promise.all` waits for several promises in parallel; the concurrency test uses it to
    send 10 upvotes at once.

46. **What is REST? Map our endpoints to HTTP methods.**
    Resources identified by URLs, manipulated with standard methods, stateless requests,
    representations as JSON. GET reads (`/api/issues`), POST creates (`/api/issues`, comments,
    upvote action), PATCH partially updates (`/status`), DELETE removes.

47. **Which status codes does the API use and why?**
    200 OK, 201 Created (new issue or comment), 204 No Content (delete), 400 Bad Request
    (validation, bad JSON, bad file), 401 Unauthorized (missing/wrong admin token), 404 Not Found,
    413 Payload Too Large (body over Express' JSON limit), 500 Internal Server Error.

48. **401 vs 403?**
    401 means "not authenticated" (no or wrong credentials); 403 means "authenticated but not
    allowed". We have only one credential, so a wrong token is 401.

49. **PUT vs PATCH?**
    PUT replaces the whole resource; PATCH changes part of it. Changing only the status is a
    partial update, so PATCH.

50. **What is JSON and how is it used here?**
    A text format for data (objects, arrays, strings, numbers, booleans, null). The API sends
    `res.json(...)`, the client reads `response.json()`, the database is a JSON file, and
    localStorage values are stored with `JSON.stringify`.

51. **Why does `fetch` not throw on a 404 or 500?**
    `fetch` rejects only on network failure. HTTP errors still resolve; you must check
    `response.ok`. Our `request()` does that and throws an `Error` with the server's message,
    `status` and `details`.

52. **What is `FormData` and why not JSON for the report?**
    `FormData` builds a `multipart/form-data` body that can contain files. JSON cannot carry a
    binary file directly. The browser sets the `Content-Type` with the boundary automatically.

53. **What is `dotenv` for, and why is `.env` not in git?**
    It loads `KEY=value` pairs from `.env` into `process.env`. Secrets (the admin token) and
    machine-specific settings stay out of the source code; `.env.example` documents which variables
    are needed.

### Maps and location

60. **Why Leaflet and react-leaflet if they were not in class?**
    A map from scratch is far too much work, and the alternatives (Google Maps) need an account and
    a billing key. Leaflet is small, open source and free, and react-leaflet only wraps it in React
    components, so the code stays the same style as the rest of the app (`MapContainer`,
    `TileLayer`, `Marker`). They are the only additions beyond the course stack, and we say so in
    the README.

61. **What is a tile layer?**
    A map is not one big image. It is cut into small square pictures (tiles) per zoom level. A
    `TileLayer` has a URL template (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) and Leaflet
    requests only the squares that are on screen, filling in zoom `z` and column `x` / row `y`.
    The tiles are data from OpenStreetMap, shown with the required attribution link.

62. **What happens without an internet connection?**
    The tiles cannot load, so the map area stays grey, and markers float on empty ground. The rest
    of the app works, because the issue data comes from our own server. The Browse list below the
    map shows every report, so the demo has a fallback.

63. **How is the map accessible?**
    The map is never the only way to do something: the pin is optional, the Browse list has every
    report (a "Skip map, go to the list" link jumps past the map), and each page repeats the location as text (district, address, coordinates). The map
    container has `role="region"` and an `aria-label`. Markers carry a text `title`, show the
    status by colour **and** the category by a letter, and a legend explains them in words.
    Keyboard users pan with the arrow keys and press the "Place pin at map centre" button. Honest
    limit: moving around many markers by keyboard is still clumsy, which is why the list exists.

64. **Why `L.divIcon` instead of the default marker?**
    The default icon is an image whose file path is wrong after Vite bundles the app, so the
    marker appears broken. A `divIcon` is HTML that we style with Tailwind, so there is no image
    path to break, and we can put a letter and a status colour in it.

65. **Why store district ids and not labels?**
    Ids (`novo-sarajevo`) are stable, ASCII and safe in URLs; the server validates them against a
    fixed list so bad values are rejected with a 400; labels can change or be translated without
    migrating data. The UI converts id to label with `districtLabel`. We also let search match the
    label so users can type what they see.

66. **How is the pin validated, and why on the server too?**
    Both coordinates or none; both numbers; inside the Sarajevo box (latitude 43.78 to 43.92,
    longitude 18.20 to 18.50). The client checks the same rules for fast feedback, but anyone can
    call the API directly, so the server is the real check, and it answers `400` with
    `details.location`. For multipart the values arrive as text, so the server runs `Number()`
    first; text that is not a number becomes `NaN` and fails the range check.

67. **How does a click on the map become a pin?**
    `useMapEvents({ click })` registers a Leaflet click handler. It must be called from a component
    rendered *inside* `MapContainer` (it needs the map from React context), so we use a tiny
    component `PlacePinOnClick` that returns `null`. The handler rounds the `latlng` and passes
    `{ lat, lng }` to the form state; a `Marker` then renders at that position.

68. **Why is `maxBounds` set on the map?**
    So the map cannot be dragged away from Sarajevo (`maxBoundsViscosity={1}` makes the edge hard),
    which fits the server rule that pins must be inside the city box. The bounds are the validation
    box padded a little so pins near the edge are not stuck against the border.

### Accessibility / WCAG

54. **What is WCAG and which level do you aim for?**
    The Web Content Accessibility Guidelines, organised around four principles: Perceivable,
    Operable, Understandable, Robust. We aim for level AA (for example a 4.5:1 text contrast ratio).

55. **What do `aria-live`, `role="alert"` and `role="status"` do?**
    They mark regions whose changes screen readers announce. `polite` waits for a pause (result
    count, "Comment posted"), `alert` interrupts immediately (errors), `status` is a polite live
    region for loading messages.

56. **What are `aria-invalid` and `aria-describedby`?**
    `aria-invalid="true"` tells assistive tech the field's value is wrong; `aria-describedby`
    points to the ids of the hint and error text so they are read together with the label.

57. **Why `tabIndex={-1}` on `<main>` and the error summary?**
    It makes an element focusable by script (`.focus()`) without adding it to the Tab order. `0`
    would add it to the Tab order (used on the scrollable admin table region).

58. **What is the first rule of ARIA?**
    Prefer native HTML elements (`<button>`, `<label>`, `<input type="radio">`) over ARIA roles on
    divs, because they already have keyboard behaviour and semantics. That is why the category
    cards are real radios.

59. **How do you support users who dislike animation?**
    The `prefers-reduced-motion: reduce` media query in `index.css` shortens animations and
    transitions; the loading spinner only spins with `motion-safe:animate-spin`.

### Tooling, CI and the v3 features

60. **What is the haversine formula and why not just subtract coordinates?**
    Degrees of latitude and longitude are angles, and a degree of longitude covers fewer metres
    the further you are from the equator. Haversine turns two latitude/longitude pairs into the
    distance along the Earth's surface (treated as a sphere). It is accurate enough for a few
    hundred metres.

61. **What is debouncing and where do you use it?**
    Waiting until events stop before acting. On the report page the nearby request is sent 400 ms
    after the pin stops moving, so dragging the pin does not send a request per movement. It is a
    `setTimeout` that the effect cleanup cancels with `clearTimeout`.

62. **What can go wrong if a slow answer arrives late, and how do you prevent it?**
    The answer for an old pin could overwrite the list for the new pin. The effect cleanup sets a
    `cancelled` flag and the code ignores answers while it is set (`useFetch` does the same with
    `ignore`).

63. **Why does the status PATCH accept both JSON and multipart?**
    JSON is enough for status and note, but a file needs `multipart/form-data`. multer only parses
    multipart bodies, so one route serves both. `afterPhoto` is refused unless the status is
    `resolved`.

64. **Why are the display settings classes on `<html>` instead of React state passed to every component?**
    CSS can then restyle the whole app from one place (`html.hc`, a larger root font size for
    `rem`), without touching each component. React only has to toggle two class names.

65. **Why `useLayoutEffect` there?**
    It runs before the browser paints. With `useEffect` the page could paint once with the default
    look and then jump to the saved settings, which is a visible flash.

66. **What does `npm ci` do and how is it different from `npm install`?**
    `npm ci` installs exactly the versions in `package-lock.json` into a clean `node_modules` and
    fails if the lock file does not match `package.json`. It is deterministic, which is what CI
    needs. `npm install` may update the lock file.

67. **What does your CI pipeline check and why does it matter?**
    On every push and pull request it installs dependencies, runs ESLint, runs the 55 API tests
    and builds the client. It proves the project works on a clean machine, not only on ours, and
    the badge in the README shows the result.

68. **Why is `react/prop-types` switched off in the ESLint config?**
    The project is plain JavaScript without PropTypes, so the rule would flag every component.
    (TypeScript or PropTypes would be the way to check props if the project grew.)

