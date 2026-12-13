# CityFix code tour

Read all 18 stops. Take turns at the keyboard. One person opens the linked lines, one explains the code and one asks the question. Swap roles every stop.

A resident sends a report from React. Express checks the request. Prisma saves rows in PostgreSQL. The API sends JSON back to React. Photo files live on disk. The server keeps sessions in memory.

## Part 1 — Express and PostgreSQL

### Stop 1. Start the server

[server/src/index.ts lines 1–7](../server/src/index.ts#L1-L7) · [server/src/app.ts lines 29–49](../server/src/app.ts#L29-L49) · [server/src/app.ts lines 60–71](../server/src/app.ts#L60-L71)

`tsx` runs the entry file. It loads the environment and starts listening. `createApp` builds the Express app, so a test can use it without starting the demo. The parsers run before the routes. The API has its own 404 handler before the built site handles page links.

**Check yourself** — Why does `/api/nothing` return JSON while `/track/CF-3CYQ9B` can open the built site?

### Stop 2. Connect the schema to PostgreSQL

[server/prisma/schema.prisma lines 1–8](../server/prisma/schema.prisma#L1-L8) · [server/prisma/schema.prisma lines 28–67](../server/prisma/schema.prisma#L28-L67) · [server/prisma/schema.prisma lines 69–112](../server/prisma/schema.prisma#L69-L112) · [server/src/databaseUrl.ts lines 3–17](../server/src/databaseUrl.ts#L3-L17) · [server/src/db.ts lines 1–6](../server/src/db.ts#L1-L6)

Find the six models. A report has many history entries. A support row joins one user to one report. A seed report may have no author. The schema also tells Prisma where to generate the client. `db.ts` passes the selected connection string to `PrismaPg` and exports one client for the server.

**Check yourself** — Which key lets Emir support two reports but stops him counting twice on one report?

### Stop 3. Save related changes together

[server/src/store.ts lines 8–15](../server/src/store.ts#L8-L15) · [server/src/store.ts lines 49–81](../server/src/store.ts#L49-L81) · [server/src/store.ts lines 83–120](../server/src/store.ts#L83-L120)

`enqueue` lets one task finish before the next starts in this process. `addReport` checks for a retry before counting recent reports. It creates the report and first history entry together. `withReport` loads an existing report inside a transaction. Every query using `tx` belongs to that transaction. If a query throws, PostgreSQL rolls back the changes.

**Check yourself** — Two new reports arrive when Amra has sent nine this hour. Which lines stop both taking the last slot?

### Stop 4. Sign in and check the role

[server/src/routes/auth.ts lines 61–87](../server/src/routes/auth.ts#L61-L87) · [server/src/auth.ts lines 8–30](../server/src/auth.ts#L8-L30) · [server/src/auth.ts lines 37–78](../server/src/auth.ts#L37-L78) · [server/src/auth.ts lines 83–100](../server/src/auth.ts#L83-L100)

Follow the email lookup and password check. After a successful login, the browser gets a random ID in the `cf_session` cookie. The server maps it to a user ID and expiry. On later requests `loadUser` looks up the current profile. A restart clears that in-memory map.

**Check yourself** — When would the same admin route return 401 or 403?

### Stop 5. Check what the browser sends

[server/src/validation.ts lines 5–49](../server/src/validation.ts#L5-L49) · [server/src/validation.ts lines 56–78](../server/src/validation.ts#L56-L78) · [server/src/routes/reports.ts lines 13–17](../server/src/routes/reports.ts#L13-L17)

The server checks types and values at runtime. Multipart coordinates arrive as text. JSON coordinates must already be numbers. Try a long string of digits as the description. It can pass the length check and still fail the word check.

**Check yourself** — Why can a request with a TypeScript type still contain a bad pin?

### Stop 6. Read a report and choose public fields

[server/src/routes/reports.ts lines 41–66](../server/src/routes/reports.ts#L41-L66) · [server/src/routes/reports.ts lines 89–112](../server/src/routes/reports.ts#L89-L112) · [server/src/store.ts lines 17–29](../server/src/store.ts#L17-L29) · [server/src/publicReport.ts lines 5–31](../server/src/publicReport.ts#L5-L31)

Compare `findMany` for My reports with `findUnique` for a tracking code. `reportDetails` counts all support rows and selects only the viewer’s own votes. `publicReport` chooses the response fields. It converts dates to strings and checks who may see a pending photo.

**Check yourself** — What can Amra see on her own report that a signed-out visitor cannot?

### Stop 7. Follow a photo

[server/src/uploads.ts lines 18–46](../server/src/uploads.ts#L18-L46) · [server/src/stripMetadata.ts lines 3–8](../server/src/stripMetadata.ts#L3-L8) · [server/src/uploads.ts lines 50–70](../server/src/uploads.ts#L50-L70)

Multer holds one upload in memory. The first bytes identify the format. The server strips metadata, writes the cleaned bytes to a hidden file and renames it. The database stores the URL. The `finally` block removes a new file if the write failed or the form was a retry.

**Check yourself** — Why does rolling back a database transaction leave the file cleanup to this function?

### Stop 8. Move a report through the queue

[server/src/routes/admin.ts lines 41–58](../server/src/routes/admin.ts#L41-L58) · [server/src/routes/admin.ts lines 64–104](../server/src/routes/admin.ts#L64-L104) · [server/src/store.ts lines 83–101](../server/src/store.ts#L83-L101) · [server/src/notifications.ts lines 20–33](../server/src/notifications.ts#L20-L33) · [server/src/notifications.ts lines 43–54](../server/src/notifications.ts#L43-L54)

The query orders reports by status, support and age. A status update needs a public note. `applyStatusChange` updates the date, clears votes, adds history and calls `notifyStatusChange` with the same `tx`. Each affected inbox keeps its newest 50 entries. Photo review has its own PATCH route.

**Check yourself** — Who gets a notification when a resident reopens a report?

### Stop 9. Compare the seed, reset and test setup

[server/scripts/seed.ts lines 31–70](../server/scripts/seed.ts#L31-L70) · [server/scripts/seed.ts lines 98–112](../server/scripts/seed.ts#L98-L112) · [server/scripts/resetDemo.ts lines 24–46](../server/scripts/resetDemo.ts#L24-L46) · [server/test/helpers.ts lines 38–67](../server/test/helpers.ts#L38-L67) · [server/test/reports.test.ts lines 234–265](../server/test/reports.test.ts#L234-L265)

The seed creates three usable accounts and 51 disabled supporters. It replaces related rows in dependency order. The demo reset also removes extra uploads. Server tests share `cityfix_test` and run one file at a time. The helper restores a snapshot before each case and uses a temporary folder for photos.

**Check yourself** — Why can one test send parallel requests even though the test files run in sequence?

## Part 2 — From stored rows to the React app

### Stop 10. Compare the two type files

[server/src/types.ts lines 5–34](../server/src/types.ts#L5-L34) · [server/src/publicReport.ts lines 12–30](../server/src/publicReport.ts#L12-L30) · [client/src/types.ts lines 7–47](../client/src/types.ts#L7-L47)

Start with `ReportDetails` on the server and `PublicReport` in the browser. Trace `_count.supports` to `supporters`. The server uses a date object. The client receives an ISO string. A signed-out response can omit `isMine`, so the client marks it optional.

**Check yourself** — Why does the browser send a `File` while the server’s `NewReport` holds a string or `null` for the photo?

### Stop 11. Mount React and choose a page

[client/src/main.tsx lines 1–19](../client/src/main.tsx#L1-L19) · [client/src/App.tsx lines 17–42](../client/src/App.tsx#L17-L42) · [client/src/auth/RequireAuth.tsx lines 10–22](../client/src/auth/RequireAuth.tsx#L10-L22)

`BrowserRouter` comes from `react-router`. Language, session and toast providers wrap the app. A language change remounts the routes so they fetch translated data. Keys based on the user ID clear old page state when the account changes. `RequireAuth` saves a return path in `next`.

**Check yourself** — Why does Express still check the admin role?

### Stop 12. Trace a request and a session change

[client/src/api.ts lines 22–49](../client/src/api.ts#L22-L49) · [client/src/useFetch.ts lines 4–24](../client/src/useFetch.ts#L4-L24) · [client/src/auth/AuthProvider.tsx lines 9–41](../client/src/auth/AuthProvider.tsx#L9-L41) · [client/src/auth/AuthContext.ts lines 16–22](../client/src/auth/AuthContext.ts#L16-L22)

`request` adds the cookie credentials and language header. A 401 outside login and the session check tells this tab to clear its user. Other tabs have their own React state. `useFetch` ignores a late response after its effect has been cleaned up.

**Check yourself** — Why should entering a wrong password leave the session-expired message off the form?

### Stop 13. Filter the list and draw the map

[client/src/pages/HomePage.tsx lines 55–66](../client/src/pages/HomePage.tsx#L55-L66) · [client/src/pages/HomePage.tsx lines 104–109](../client/src/pages/HomePage.tsx#L104-L109) · [client/src/pages/HomePage.tsx lines 174–178](../client/src/pages/HomePage.tsx#L174-L178) · [client/src/components/CityMap.tsx lines 52–70](../client/src/components/CityMap.tsx#L52-L70) · [client/src/map/clusters.ts lines 18–31](../client/src/map/clusters.ts#L18-L31) · [client/src/map/BaseMap.tsx lines 40–98](../client/src/map/BaseMap.tsx#L40-L98)

The list and map both receive `visible`. City totals come from the original response. Pins use clusters. The heatmap needs individual points. The page imports its map directly. `BaseMap` catches startup failures and listens for map errors. The list stays usable.

**Check yourself** — Why would a single point for a whole cluster make the heatmap misleading?

### Stop 14. Submit the four-step form

[client/src/pages/ReportPage.tsx lines 23–35](../client/src/pages/ReportPage.tsx#L23-L35) · [client/src/pages/ReportPage.tsx lines 54–94](../client/src/pages/ReportPage.tsx#L54-L94) · [client/src/components/LocationPicker.tsx lines 65–90](../client/src/components/LocationPicker.tsx#L65-L90) · [client/src/api.ts lines 89–91](../client/src/api.ts#L89-L91) · [client/src/pages/ReportPage.test.tsx lines 164–175](../client/src/pages/ReportPage.test.tsx#L164-L175)

One `ReportForm` holds the pin, category, text, photo and request ID. The neighborhood list can place the pin without a map. The first three submits check the current step. Step four calls `createReport`. Read the test that retries after an error.

**Check yourself** — Which value must stay the same for the server to return the first tracking code?

### Stop 15. Track a repair and vote

[client/src/pages/TrackPage.tsx lines 55–82](../client/src/pages/TrackPage.tsx#L55-L82) · [client/src/components/ReportProgress.tsx lines 8–27](../client/src/components/ReportProgress.tsx#L8-L27) · [client/src/components/ReportPhotos.tsx lines 8–27](../client/src/components/ReportPhotos.tsx#L8-L27) · [client/src/components/MeTooButton.tsx lines 38–56](../client/src/components/MeTooButton.tsx#L38-L56) · [server/src/store.ts lines 136–158](../server/src/store.ts#L136-L158)

The latest history entry sets the current step. The range input controls how much of the repair photo shows. Me too changes the count immediately and restores the old value on error. A Still broken vote can reopen a fixed report.

**Check yourself** — How does the tracking page avoid showing a date from an earlier repair?

### Stop 16. Compare the account, bell and staff views

[client/src/pages/AccountPage.tsx lines 12–25](../client/src/pages/AccountPage.tsx#L12-L25) · [client/src/components/NotificationBell.tsx lines 23–58](../client/src/components/NotificationBell.tsx#L23-L58) · [client/src/components/usePanel.ts lines 5–28](../client/src/components/usePanel.ts#L5-L28) · [client/src/components/admin/ReportQueue.tsx lines 40–56](../client/src/components/admin/ReportQueue.tsx#L40-L56) · [client/src/components/Toast.tsx lines 24–46](../client/src/components/Toast.tsx#L24-L46)

The account loads the resident’s own reports. The bell checks for news on a visible page and every 60 seconds while visible. `usePanel` remembers where it opened. After a staff save the queue updates its row, asks the server for the sorted list and shows a message. `showToast` starts a four-second timer.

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

1. Open the [seed report](../server/data/seed.json#L700) with code `CF-3CYQ9B`. For new reports, [server/src/store.ts lines 42–46](../server/src/store.ts#L42-L46) makes a code and [client/src/components/ReportSuccess.tsx lines 32–43](../client/src/components/ReportSuccess.tsx#L32-L43) shows it.
2. Follow `/track/CF-3CYQ9B` through [client/src/App.tsx lines 29–30](../client/src/App.tsx#L29-L30) and [client/src/pages/TrackPage.tsx lines 86–91](../client/src/pages/TrackPage.tsx#L86-L91).
3. Find the GET request in [client/src/api.ts lines 93–94](../client/src/api.ts#L93-L94). Read the lookup in [server/src/routes/reports.ts lines 101–108](../server/src/routes/reports.ts#L101-L108).
4. Explain which fields reach [client/src/components/ReportHistory.tsx lines 14–35](../client/src/components/ReportHistory.tsx#L14-L35) when Amra opens the page and when Lejla opens it.

## Rehearse as a team

| Student | Lead the first round | Explain on the next round |
| --- | --- | --- |
| 1 | Stops 1–6, from Express to the public response | Stops 13–18 |
| 2 | Stops 7–12, from uploads to client requests | Stops 1–6 |
| 3 | Stops 13–18, from the map to themes | Stops 7–12 |

Finish with the [oral exam questions](STUDY_GUIDE.md) and the [live demo](DEMO_SCRIPT.md).
