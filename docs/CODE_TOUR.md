# CityFix code tour

A reading order for the whole team. Every member must be able to answer questions about **any** part
of the code, so everyone reads every stop. Plan about two hours: one hour for the server, one for the client.

How to read each stop:
1. Open the file and find the named functions.
2. Read the "Notice" lines: they are the things examiners like to ask about.
3. Answer the "Check yourself" question out loud before moving on.

When you finish, practise with [STUDY_GUIDE.md](STUDY_GUIDE.md) (questions and answers) and run the
demo from [DEMO_SCRIPT.md](DEMO_SCRIPT.md).

## The big picture

```
Browser (React, client/)                         Server (Express, server/)
─────────────────────────                        ──────────────────────────
pages/*.jsx  ──calls──>  api.js  ──fetch /api──>  app.js ──> routes/*.js ──> store.js ──> data/db.json
     ▲                     │                          │                       (one write at a time)
     │                cookie "session"           auth.js (sessions Map)
 components/, map/,        │                     uploads.js + stripMetadata.js ──> uploads/*.jpg
 i18n/ (EN | BS)     <── JSON response ──────────  publicReport.js (only public fields go out)
```

- **One language for both sides:** JavaScript. React 18 + Vite + Tailwind in the browser, Node + Express on the server.
- **No database server:** data lives in one JSON file. `store.js` is the only code that writes it.
- **Sessions:** a random id in an httpOnly cookie, mapped to a user id in server memory.

## Part 1 — Server (read in this order)

### Stop 1. Start and wiring
[server/src/index.js](../server/src/index.js) → [server/src/app.js](../server/src/app.js) · `createApp`

- **Notice:** `index.js` only starts listening. `createApp` builds the app, so tests can create a fresh app with a temporary database.
- **Notice:** the order of `app.use`: JSON and cookie parsers first, then one router per area (`/api/auth`, `/api/reports`, `/api/admin`, `/api/status`, `/api/notifications`), then 404 and the error handler last.
- **Check yourself:** what happens to a request for `/api/nothing`?

### Stop 2. The data store
[server/src/store.js](../server/src/store.js) · `readJson, enqueue, save, addReport, withReport, updateReportStatus`

- **Notice:** `enqueue` chains every write onto one promise, so two requests can never write the file at the same time.
- **Notice:** `save` writes a temporary file and then renames it: a reader never sees a half-written file.
- **Notice:** `addReport` counts the 10-per-hour limit *inside* the queued write, so two quick requests cannot both take the last slot.
- **Notice:** `withReport` is the shared "read, find the report by code, change it, save" step for status changes, "still broken" and support.
- **Check yourself:** why is the hourly limit checked inside the queue and not in the route?

### Stop 3. Who are you? Sessions and passwords
[server/src/auth.js](../server/src/auth.js) · `hashPassword, verifyPassword, createSessions, requireUser, requireResident, requireAdmin`

- **Notice:** passwords are hashed with scrypt and a random salt; only the hash is stored.
- **Notice:** `createSessions` keeps a `Map` from session id to user id and expiry. A restart signs everybody out; that is expected.
- **Notice:** the cookie is `httpOnly` (JavaScript cannot read it) and `sameSite: 'lax'`.
- **Check yourself:** what is the difference between `requireUser` and `requireAdmin`?

### Stop 4. Checking input
[server/src/validation.js](../server/src/validation.js) · `reportError, reportLocationError, registrationError, loginError, trimmed, normalizeCode`

- **Notice:** the server never trusts the browser. The same rules exist in the client for nice messages, but only these count.
- **Check yourself:** where is "the pin must be inside Sarajevo" checked, and why there?

### Stop 5. Reports API
[server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes` and [server/src/publicReport.js](../server/src/publicReport.js) · `publicReport`

- **Notice:** list, create (with optional photo), nearby, mine, one report by code, "still broken", support (POST adds, DELETE removes).
- **Notice:** `requestId` makes creating a report idempotent: sending the same form twice returns the first report with `duplicate: true`.
- **Notice:** `publicReport` lists the public fields one by one, so a new private field can never leak by accident (the author's id never leaves the server).
- **Check yourself:** what does a resident see for a report they did not write, compared with their own?

### Stop 6. Photos
[server/src/uploads.js](../server/src/uploads.js) · `imageExtension, saveCleanPhoto, withPhoto` and [server/src/stripMetadata.js](../server/src/stripMetadata.js) · `stripMetadata`

- **Notice:** the file type comes from the first bytes (the "magic number"), not from the file name.
- **Notice:** `stripMetadata` removes EXIF/GPS from JPEG, PNG and WebP without a library, so a photo never reveals where someone lives.
- **Notice:** `withPhoto` deletes the uploaded file again if the database write fails or the report was a duplicate.
- **Check yourself:** why is a photo called `report.jpg` that is really a PNG still accepted, and saved as `.png`?

### Stop 7. Admin, notifications and city status
[server/src/routes/admin.js](../server/src/routes/admin.js) · `adminRoutes, queueOrder` · [server/src/notifications.js](../server/src/notifications.js) · `notifyStatusChange` · [server/src/routes/notifications.js](../server/src/routes/notifications.js) · `notificationRoutes` · [server/src/routes/status.js](../server/src/routes/status.js) · `statusRoutes` · [server/src/reportStats.js](../server/src/reportStats.js) · `statusCounts, avgDaysToFix`

- **Notice:** an admin status change needs a public note (3–200 characters); an "after" photo is only allowed when marking fixed, and the old after photo is deleted.
- **Notice:** `notifyStatusChange` runs inside the same queued write as the status change, so both are saved together.
- **Check yourself:** who gets a notification when a fixed report is reopened with "still broken"?

### Stop 8. Tests and scripts
[server/test/helpers.js](../server/test/helpers.js) · `postAuth` · test files: `auth`, `reports`, `admin`, `photos`, `notifications`, `status`, `stripMetadata` · [server/scripts/seed.js](../server/scripts/seed.js) · `seedDatabase` · [server/scripts/resetDemo.js](../server/scripts/resetDemo.js)

- **Notice:** every test gets a fresh copy of the seed data in a temporary folder; tests never touch `data/db.json`.
- **Notice:** `npm test` runs 91 tests with Node's built-in test runner and supertest. GitHub Actions runs lint, tests and build on every push ([.github/workflows/ci.yml](../.github/workflows/ci.yml)).
- **Check yourself:** pick one test in `reports.test.js` and explain what would break if it failed.

## Part 2 — Client (read in this order)

### Stop 9. Start, routes and guards
[client/src/main.jsx](../client/src/main.jsx) → [client/src/App.jsx](../client/src/App.jsx) · [client/src/auth/RequireAuth.jsx](../client/src/auth/RequireAuth.jsx) · `RequireAuth`

- **Notice:** providers wrap the app (language, auth), then react-router maps each URL to a page.
- **Notice:** some pages get `key={userId}`: when the account changes, React throws the old page state away.
- **Notice:** `RequireAuth` only improves the experience; the server still checks every request.
- **Check yourself:** what happens if a resident types `/admin` in the address bar?

### Stop 10. Talking to the server
[client/src/api.js](../client/src/api.js) · `request` · [client/src/useFetch.js](../client/src/useFetch.js) · `useFetch` · [client/src/auth/AuthContext.jsx](../client/src/auth/AuthContext.jsx) · `AuthProvider, useAuth`

- **Notice:** every call goes through `request`: `/api` prefix, cookies, JSON, and one place for errors.
- **Notice:** a 401 answer fires `cityfix:session-ended`; `AuthProvider` signs the user out and shows "Your session has ended".
- **Notice:** `useFetch` ignores an answer that arrives after the page already asked for something newer.
- **Notice:** a BroadcastChannel tells other tabs about sign-in and sign-out.
- **Check yourself:** how does a page show "loading", data or an error with `useFetch`?

### Stop 11. Home page and the maps
[client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `HomePage` · [client/src/map/MapSlot.jsx](../client/src/map/MapSlot.jsx) · `MapSlot` · [client/src/map/BaseMap.jsx](../client/src/map/BaseMap.jsx) · `BaseMap` · [client/src/components/CityMap.jsx](../client/src/components/CityMap.jsx) · `CityMap, ReportMap` · [client/src/map/clusters.js](../client/src/map/clusters.js) · `addReportLayers, syncReports` · [client/src/map/pins.js](../client/src/map/pins.js)

- **Notice:** MapLibre is about 1 MB, so maps are loaded later with `React.lazy`; the page and list appear first.
- **Notice:** `MapSlot` = "Loading map…" while downloading, and an error boundary (the only class component) if the map cannot load. The page keeps working without the map.
- **Notice:** reports become GeoJSON; nearby pins merge into numbered clusters.
- **Check yourself:** why does the report form still work when WebGL is turned off?

### Stop 12. Reporting a problem
[client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `ReportForm` · [client/src/components/LocationPicker.jsx](../client/src/components/LocationPicker.jsx) · `LocationPicker` · [client/src/components/PickerMap.jsx](../client/src/components/PickerMap.jsx) · `DraggablePin` · [client/src/components/PhotoInput.jsx](../client/src/components/PhotoInput.jsx) · `photoError` · [client/src/components/NearbyReports.jsx](../client/src/components/NearbyReports.jsx)

- **Notice:** three ways to pick a location: click or drag on the map, choose a neighborhood, or "Use my location".
- **Notice:** on submit with errors, focus jumps to the first wrong field, and the message is linked with `aria-describedby`.
- **Notice:** "Nearby reports" suggests "me too" before someone creates a duplicate.
- **Check yourself:** follow the form data from the Submit button to `addReport` in `store.js`.

### Stop 13. Tracking a report
[client/src/pages/TrackPage.jsx](../client/src/pages/TrackPage.jsx) · `TrackingForm, ReportDetail` · [client/src/components/ReportInfo.jsx](../client/src/components/ReportInfo.jsx) · [client/src/components/ReportPhotos.jsx](../client/src/components/ReportPhotos.jsx) · [client/src/components/ReportHistory.jsx](../client/src/components/ReportHistory.jsx) · [client/src/components/MeTooButton.jsx](../client/src/components/MeTooButton.jsx) · [client/src/components/StillBroken.jsx](../client/src/components/StillBroken.jsx) · [client/src/statuses.js](../client/src/statuses.js)

- **Notice:** anyone can track with the code (no account needed); only residents can support or say "still broken".
- **Notice:** `statuses.js` is the one place for status names and colors used by chips, the queue and the status page.
- **Check yourself:** what changes on screen after the second resident presses "Still broken"?

### Stop 14. Account, bell and admin
[client/src/pages/AccountPage.jsx](../client/src/pages/AccountPage.jsx) · [client/src/components/NotificationBell.jsx](../client/src/components/NotificationBell.jsx) · `NotificationBell` · [client/src/pages/AdminDashboardPage.jsx](../client/src/pages/AdminDashboardPage.jsx) · [client/src/components/admin/ReportQueue.jsx](../client/src/components/admin/ReportQueue.jsx) · `ReportQueue` · [client/src/components/admin/StatusUpdatePanel.jsx](../client/src/components/admin/StatusUpdatePanel.jsx) · `StatusUpdatePanel` · [client/src/pages/StatusPage.jsx](../client/src/pages/StatusPage.jsx)

- **Notice:** the bell asks the server every 60 seconds, but only while the tab is visible.
- **Notice:** after a save the queue asks the server again, because the server decides the order.
- **Check yourself:** why is polling simpler than WebSockets for this project, and what is its cost?

### Stop 15. Language, display and accessibility
[client/src/i18n/LanguageProvider.jsx](../client/src/i18n/LanguageProvider.jsx) · `useT` · [client/src/i18n/bs.js](../client/src/i18n/bs.js) · [client/src/components/DisplaySettings.jsx](../client/src/components/DisplaySettings.jsx) · [client/src/components/NavBar.jsx](../client/src/components/NavBar.jsx) · [client/index.html](../client/index.html) · [docs/ACCESSIBILITY.md](ACCESSIBILITY.md)

- **Notice:** the English sentence *is* the key: `t('Report a problem')` returns the Bosnian sentence in BS mode, or the same English text.
- **Notice:** dates and numbers use `Intl` with the `hr-BA` locale, because Chrome's Bosnian data is incomplete.
- **Notice:** text size and high contrast are CSS variables; a tiny script in `index.html` applies them before the first paint, so nothing flashes.
- **Check yourself:** how was accessibility measured, and what were the results?

## Follow one value (do this together)

Take the tracking code `CF-3CYQ9B` and trace it:

1. `store.js` · `trackingCode` creates codes like this when a report is saved.
2. `ReportSuccess.jsx` shows the code to the resident after submitting.
3. The URL `/track/CF-3CYQ9B` → `App.jsx` route → `TrackPage.jsx`.
4. `api.js` → `GET /api/reports/CF-3CYQ9B` → `reports.js` uses `normalizeCode`, finds it, returns `publicReport`.
5. The admin changes the status → `admin.js` → `updateReportStatus` + `notifyStatusChange` → the author's bell shows it within 60 seconds.

## Who presents what (everyone still learns everything)

| Person | Leads the explanation of | Backup for |
|---|---|---|
| 1 | Stops 1–4: server start, store, sessions, validation | Stops 13–15 |
| 2 | Stops 5–8: reports API, photos, admin, tests | Stops 9–12 |
| 3 | Stops 9–15: React app, maps, forms, accessibility | Stops 1–8 |
