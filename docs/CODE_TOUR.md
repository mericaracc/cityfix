# CityFix code tour

Read all 18 stops. Take turns at the keyboard. One person opens the linked lines, one explains the code and one asks the question. Swap roles every stop.

A resident sends a report from React. Express checks the request. The server uses better-sqlite3 to save rows in a SQLite file. The API sends JSON back to React. Photo files live on disk. The server keeps sessions in memory.

## Part 1 — Express and SQLite

### Stop 1. Start the server

[server/src/index.ts lines 1–7](../server/src/index.ts#L1-L7) · [server/src/app.ts lines 29–49](../server/src/app.ts#L29-L49) · [server/src/app.ts lines 60–71](../server/src/app.ts#L60-L71)

`tsx` runs the entry file. It loads the environment and starts listening. `createApp` builds the Express app, so a test can use it without starting the demo. The parsers run before the routes. The API has its own 404 handler before the built site handles page links.

**Check yourself** — Why does `/api/nothing` return JSON while `/track/CF-3CYQ9B` can open the built site?

### Stop 2. Open the SQLite file and create the tables

[server/src/database/database.ts lines 1–10](../server/src/database/database.ts#L1-L10) · [server/src/database/database.ts lines 11–40](../server/src/database/database.ts#L11-L40) · [server/src/database/database.ts lines 42–64](../server/src/database/database.ts#L42-L64) · [server/src/database/database.ts lines 66–78](../server/src/database/database.ts#L66-L78) · [server/src/types.ts lines 19–38](../server/src/types.ts#L19-L38)

`new Database(...)` opens `server/data/cityfix.db` or creates it on first use. One `db.exec` runs `CREATE TABLE IF NOT EXISTS` for `users`, `reports`, `statusChanges`, `supports`, `stillBrokenVotes` and `notifications`. Column names match the TypeScript fields. A `PRIMARY KEY` identifies a row. Reports use `TEXT` for IDs and `REAL` for coordinates. With `INTEGER PRIMARY KEY AUTOINCREMENT`, SQLite assigns each history entry a new number. `NOT NULL` means a value is required.

**Check yourself** — Which column links a history entry to a report? Can that column be `NULL`?

### Stop 3. Check the hourly limit and save a report

[server/src/database/store.ts lines 9–15](../server/src/database/store.ts#L9-L15) · [server/src/database/store.ts lines 73–104](../server/src/database/store.ts#L73-L104) · [server/src/database/store.ts lines 43–57](../server/src/database/store.ts#L43-L57)

`addReport` checks for a retry first. For a new report, `countRows` counts this resident’s reports from the last hour. Ten is the limit. With fewer than ten, the store uses `db.prepare(sql).run(...)` to insert the report, then its first history entry. `better-sqlite3` runs each statement synchronously. There is no `await` between the count and the insert, so another request in this Express process cannot run between them.

**Check yourself** — Two new reports arrive when Amra has sent nine this hour. Which lines stop both taking the last slot?

### Stop 4. Sign in and check the role

[server/src/routes/auth.ts lines 60–90](../server/src/routes/auth.ts#L60-L90) · [server/src/auth/auth.ts lines 7–29](../server/src/auth/auth.ts#L7-L29) · [server/src/auth/auth.ts lines 36–74](../server/src/auth/auth.ts#L36-L74) · [server/src/auth/auth.ts lines 76–93](../server/src/auth/auth.ts#L76-L93)

Follow the email lookup and password check. After a successful login, the browser gets a random ID in the `cf_session` cookie. The server maps it to a user ID and expiry. On later requests `loadUser` looks up the current profile. A restart clears that in-memory map.

**Check yourself** — When would the same admin route return 401 or 403?

### Stop 5. Check what the browser sends

[server/src/validation/validation.ts lines 4–23](../server/src/validation/validation.ts#L4-L23) · [server/src/validation/validation.ts lines 25–53](../server/src/validation/validation.ts#L25-L53) · [server/src/validation/profanity.ts lines 6–54](../server/src/validation/profanity.ts#L6-L54) · [server/src/routes/reports.ts lines 12–16](../server/src/routes/reports.ts#L12-L16)

The server checks types and values at runtime. Multipart coordinates arrive as text. JSON coordinates must already be numbers. Try a long string of digits as the description. It can pass the length check and still fail the word check. Then `hasOffensiveWords` removes accents, reads `sh1t` as `shit` and compares each whole word with the English, Bosnian and Turkish lists. The client has an identical copy of `profanity.ts`.

**Check yourself** — Why can a request with a TypeScript type still contain a bad pin?

### Stop 6. Read a report and choose public fields

[server/src/routes/reports.ts lines 82–88](../server/src/routes/reports.ts#L82-L88) · [server/src/routes/reports.ts lines 90–94](../server/src/routes/reports.ts#L90-L94) · [server/src/database/store.ts lines 12–35](../server/src/database/store.ts#L12-L35) · [server/src/reports/publicReport.ts lines 5–32](../server/src/reports/publicReport.ts#L5-L32)

The `/mine` route uses `.all(authorId)` to read every matching row. `findReport` uses `.get(code)` to read one. The `?` in `WHERE code = ?` is a placeholder. Passing the code separately prevents SQL injection. `reportDetails` adds history, counts and the viewer’s votes. `publicReport` chooses which fields to send and who can see a pending photo.

**Check yourself** — What can Amra see on her own report that a signed-out visitor cannot?

### Stop 7. Follow a photo

[server/src/uploads/uploads.ts lines 18–46](../server/src/uploads/uploads.ts#L18-L46) · [server/src/uploads/stripMetadata.ts lines 3–8](../server/src/uploads/stripMetadata.ts#L3-L8) · [server/src/uploads/uploads.ts lines 50–70](../server/src/uploads/uploads.ts#L50-L70)

Multer holds one upload in memory. The first bytes identify the format. The server strips metadata, writes the cleaned bytes to a hidden file and renames it. The database stores the URL. The `finally` block removes a new file if the write failed or the form was a retry.

**Check yourself** — If a retry returns the original report, which photo does `finally` delete and why?

### Stop 8. Move a report through the queue

[server/src/routes/admin.ts lines 36–54](../server/src/routes/admin.ts#L36-L54) · [server/src/routes/admin.ts lines 56–100](../server/src/routes/admin.ts#L56-L100) · [server/src/database/store.ts lines 106–130](../server/src/database/store.ts#L106-L130) · [server/src/notifications/notifications.ts lines 21–32](../server/src/notifications/notifications.ts#L21-L32) · [server/src/notifications/notifications.ts lines 34–52](../server/src/notifications/notifications.ts#L34-L52)

The admin route uses JavaScript’s `Array.sort` to put Open first, then In progress, then Fixed. Within a status, more support comes first. The oldest report wins a tie. A status change needs a public note. `applyStatusChange` updates the report, clears votes, adds history and calls `notifyStatusChange`. These are separate SQL statements. If the server stops halfway, some changes can stay saved. Each inbox keeps its newest 50 entries. Photo review has its own PATCH route.

**Check yourself** — Who gets a notification when a resident reopens a report?

### Stop 9. Compare the seed, reset and test setup

[server/scripts/seed.ts lines 33–74](../server/scripts/seed.ts#L33-L74) · [server/scripts/seed.ts lines 76–115](../server/scripts/seed.ts#L76-L115) · [server/scripts/resetDemo.ts lines 23–43](../server/scripts/resetDemo.ts#L23-L43) · [server/test/helpers.ts lines 38–67](../server/test/helpers.ts#L38-L67) · [server/test/reports.test.ts lines 241–272](../server/test/reports.test.ts#L241-L272) · [server/package.json lines 9–17](../server/package.json#L9-L17)

The seed creates three accounts that can sign in and 51 supporters who cannot. `replaceDatabase` clears all six tables with `DELETE FROM` and inserts the sample rows. The demo reset also removes extra uploads. Server tests share `server/data/cityfix-test.db` and run one file at a time. The helper restores a snapshot before each case and uses a temporary folder for photos.

**Check yourself** — Why can one test send parallel requests even though the test files run in sequence?

## Part 2 — From stored rows to the React app

### Stop 10. Compare the two type files

[server/src/types.ts lines 74–93](../server/src/types.ts#L74-L93) · [server/src/database/store.ts lines 21–35](../server/src/database/store.ts#L21-L35) · [server/src/reports/publicReport.ts lines 12–31](../server/src/reports/publicReport.ts#L12-L31) · [client/src/types.ts lines 7–47](../client/src/types.ts#L7-L47)

Compare `ReportDetails` on the server with `PublicReport` in the browser. Trace the count of rows in `supports` to `supporters` in the JSON. Dates are ISO strings on both sides. A signed-out response omits `isMine`, so the client marks it optional.

**Check yourself** — Why does the browser send a `File` while the server’s `NewReport` holds a string or `null` for the photo?

### Stop 11. Mount React and choose a page

[client/src/main.tsx lines 1–19](../client/src/main.tsx#L1-L19) · [client/src/App.tsx lines 17–42](../client/src/App.tsx#L17-L42) · [client/src/auth/RequireAuth.tsx lines 10–22](../client/src/auth/RequireAuth.tsx#L10-L22)

`BrowserRouter` comes from `react-router`. Language, session and toast providers wrap the app. A language change remounts the routes so they fetch translated data. Keys based on the user ID clear old page state when the account changes. `RequireAuth` saves a return path in `next`.

**Check yourself** — Why does Express still check the admin role?

### Stop 12. Trace a request and a session change

[client/src/api.ts lines 22–49](../client/src/api.ts#L22-L49) · [client/src/useFetch.ts](../client/src/useFetch.ts) · [client/src/auth/AuthProvider.tsx lines 9–41](../client/src/auth/AuthProvider.tsx#L9-L41) · [client/src/auth/AuthContext.ts lines 16–22](../client/src/auth/AuthContext.ts#L16-L22)

`request` adds the cookie credentials and language header. A 401 outside login and the session check tells this tab to clear its user. Other tabs have their own React state. `useFetch` ignores a late response after its effect has been cleaned up. Callers pass a stable API function or wrap a request with `useCallback` so only a change to its inputs or refresh key triggers another request.

**Check yourself** — Why should entering a wrong password leave the session-expired message off the form?

### Stop 13. Filter the list and draw the map

[client/src/pages/HomePage.tsx lines 56–65](../client/src/pages/HomePage.tsx#L56-L65) · [client/src/pages/HomePage.tsx lines 113–117](../client/src/pages/HomePage.tsx#L113-L117) · [client/src/pages/HomePage.tsx lines 184–188](../client/src/pages/HomePage.tsx#L184-L188) · [client/src/components/CityMap.tsx lines 52–76](../client/src/components/CityMap.tsx#L52-L76) · [client/src/components/ReportPreview.tsx lines 17–61](../client/src/components/ReportPreview.tsx#L17-L61) · [client/src/map/clusters.ts lines 18–31](../client/src/map/clusters.ts#L18-L31) · [client/src/map/BaseMap.tsx lines 51–99](../client/src/map/BaseMap.tsx#L51-L99)

The list and map both receive `visible`. Status counts use `matches`; All counts `found`, because it also clears the category. City totals come from the original response. A pin calls `onOpen` with its code, and `ReportPreview` shows that report over the map with its photo, Me too and a details link. The card looks the report up in `visible`, so a filter that hides the report closes it. Pins use clusters. The heatmap needs individual points. The page imports its map directly. `BaseMap` catches startup failures and listens for map errors. The list stays usable.

**Check yourself** — Why would a single point for a whole cluster make the heatmap misleading?

### Stop 14. Submit the four-step form

[client/src/pages/ReportPage.tsx lines 24–36](../client/src/pages/ReportPage.tsx#L24-L36) · [client/src/pages/ReportPage.tsx lines 55–95](../client/src/pages/ReportPage.tsx#L55-L95) · [client/src/pages/ReportPage.tsx lines 186–194](../client/src/pages/ReportPage.tsx#L186-L194) · [client/src/components/YourReports.tsx lines 9–32](../client/src/components/YourReports.tsx#L9-L32) · [client/src/components/LocationPicker.tsx lines 65–90](../client/src/components/LocationPicker.tsx#L65-L90) · [client/src/api.ts lines 93–95](../client/src/api.ts#L93-L95) · [client/src/pages/ReportPage.test.tsx lines 165–176](../client/src/pages/ReportPage.test.tsx#L165-L176)

Above the form, `YourReports` loads the resident's own reports with `getMyReports` and shows the newest three with their status. One `ReportForm` holds the pin, category, text, photo and request ID. The neighborhood list can place the pin without a map. The first three submits check the current step. Step four calls `createReport`. Read the test that retries after an error.

**Check yourself** — Which value must stay the same for the server to return the first tracking code?

### Stop 15. Track a repair and vote

[client/src/pages/TrackPage.tsx lines 55–82](../client/src/pages/TrackPage.tsx#L55-L82) · [client/src/components/ReportProgress.tsx lines 8–27](../client/src/components/ReportProgress.tsx#L8-L27) · [client/src/components/ReportPhotos.tsx lines 19–39](../client/src/components/ReportPhotos.tsx#L19-L39) · [client/src/components/MeTooButton.tsx lines 38–56](../client/src/components/MeTooButton.tsx#L38-L56) · [server/src/database/store.ts lines 147–164](../server/src/database/store.ts#L147-L164)

The latest history entry sets the current step. The resident's photo shows as Before. When staff mark the report fixed with a photo, it shows beside it as After. Me too changes the count immediately and restores the old value on error. A Still broken vote can reopen a fixed report.

**Check yourself** — How does the tracking page avoid showing a date from an earlier repair?

### Stop 16. Compare the account, bell and staff views

[client/src/pages/AccountPage.tsx lines 12–25](../client/src/pages/AccountPage.tsx#L12-L25) · [client/src/components/NotificationBell.tsx lines 23–58](../client/src/components/NotificationBell.tsx#L23-L58) · [client/src/components/usePanel.ts lines 5–28](../client/src/components/usePanel.ts#L5-L28) · [client/src/components/admin/ReportQueue.tsx lines 40–75](../client/src/components/admin/ReportQueue.tsx#L40-L75) · [client/src/components/Toast.tsx lines 24–46](../client/src/components/Toast.tsx#L24-L46)

The account loads the resident’s own reports. The bell checks for news on a visible page and every 60 seconds while visible. `usePanel` remembers where it opened. After a staff save the queue updates its row, asks the server for the sorted list and shows a message. Delete asks in the row first; after the server answers 204 the queue drops the row and moves focus to its heading. `showToast` starts a four-second timer.

**Check yourself** — Why does the queue return to All after a status change?

### Stop 17. Read the interface in two languages

[client/src/i18n/LanguageProvider.tsx lines 18–39](../client/src/i18n/LanguageProvider.tsx#L18-L39) · [client/src/i18n/useLanguage.ts lines 15–23](../client/src/i18n/useLanguage.ts#L15-L23) · [client/src/pages/StatusPage.tsx lines 80–108](../client/src/pages/StatusPage.tsx#L80-L108) · [client/src/index.css lines 396–420](../client/src/index.css#L396-L420)

`t` looks up an English sentence in the Bosnian dictionary and fills placeholders. The provider sets the document language for screen readers. City status presents the same counts as bars and as a table. A visually hidden wrapper clips the table while keeping its headers available to screen readers.

**Check yourself** — Why is `aria-hidden` on the bars while the table stays in the accessibility tree?

### Stop 18. Follow a card from TypeScript to CSS

[client/src/components/ReportCard.tsx lines 9–24](../client/src/components/ReportCard.tsx#L9-L24) · [client/src/components/ReportCard.module.css lines 1–22](../client/src/components/ReportCard.module.css#L1-L22) · [client/src/index.css lines 1–82](../client/src/index.css#L1-L82) · [client/src/index.css lines 251–263](../client/src/index.css#L251-L263) · [client/index.html lines 7–25](../client/index.html#L7-L25) · [client/src/components/DisplaySettings.tsx lines 39–58](../client/src/components/DisplaySettings.tsx#L39-L58)

Vite gives the local `.card` class a unique name. React gets that name from `styles.card`. The selector `:global(html.light) .card` keeps the theme class global and the card local. The badge uses `data-tone` to choose a color. The page restores saved settings before React starts.

**Check yourself** — What would break if the module renamed the `light` class on the root element?

## Trace one code together

1. Open the [seed report](../server/data/seed.json#L700) with code `CF-3CYQ9B`. For new reports, [server/src/database/store.ts lines 66–71](../server/src/database/store.ts#L66-L71) makes a code and [client/src/components/ReportSuccess.tsx lines 32–46](../client/src/components/ReportSuccess.tsx#L32-L46) shows it.
2. Follow `/track/CF-3CYQ9B` through [client/src/App.tsx lines 29–30](../client/src/App.tsx#L29-L30) and [client/src/pages/TrackPage.tsx lines 86–91](../client/src/pages/TrackPage.tsx#L86-L91).
3. Find the GET request in [client/src/api.ts lines 97–98](../client/src/api.ts#L97-L98). Read the lookup in [server/src/routes/reports.ts lines 90–94](../server/src/routes/reports.ts#L90-L94).
4. Explain which fields reach [client/src/components/ReportHistory.tsx lines 14–35](../client/src/components/ReportHistory.tsx#L14-L35) when Amra opens the page and when Lejla opens it.

## Rehearse as a team

| Student | Lead the first round | Explain on the next round |
| --- | --- | --- |
| 1 | Stops 1–6, from Express to the public response | Stops 13–18 |
| 2 | Stops 7–12, from uploads to client requests | Stops 1–6 |
| 3 | Stops 13–18, from the map to themes | Stops 7–12 |

Finish with the [oral exam questions](STUDY_GUIDE.md) and the [live demo](DEMO_SCRIPT.md).
