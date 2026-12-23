# CityFix oral exam study guide

Practice in pairs. Cover the answer, explain the idea in your own words, then open the linked file and find the named function. For a walkthrough, follow one value such as the tracking code across the browser, API and store.

## Architecture

1. **What does the browser do, and what does the server decide?**  
   React collects the pin, category, text and optional photo. Express checks the session and input. It chooses the nearest neighborhood. The store inserts the report, then its first history entry.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportForm` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L37-L62) · `createReport` • [server/src/database/store.ts](../server/src/database/store.ts#L73-L104) · `addReport`

2. **How does selecting a card reach the database?**  
   The title links to `/track/:code`. The tracking page calls `getReport`. Express trims the code and converts it to uppercase. `findReport` runs `SELECT * FROM reports WHERE code = ?` with `.get(code)`. The API returns the fields allowed for that viewer.  
   [client/src/components/ReportCard.tsx](../client/src/components/ReportCard.tsx) · `ReportCard` • [client/src/pages/TrackPage.tsx](../client/src/pages/TrackPage.tsx) · `ReportDetail` • [client/src/api.ts](../client/src/api.ts) · `getReport` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L90-L94) · `reportRoutes` • [server/src/database/store.ts](../server/src/database/store.ts#L17-L19) · `findReport`

3. **Why is there a shared API file?**  
   It keeps the `/api` prefix, cookie handling, JSON encoding and error handling in one place. A page can call a short function such as `getReports()`.  
   [client/src/api.ts](../client/src/api.ts) · `request, getReports`

4. **Which parts survive a restart?**  
   SQLite keeps users, reports, history, support, votes and notifications in `server/data/cityfix.db`. Photo files stay on disk. A restart clears sessions and the login and registration counters held in memory.  
   [server/src/database/database.ts](../server/src/database/database.ts#L4-L78) • [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L28-L46) · `saveCleanPhoto` • [server/src/auth/auth.ts](../server/src/auth/auth.ts#L36-L53) · `createSessions` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L14-L22) · `authRoutes`

## Server and Express

5. **Where does the server start?**  
   The entry module loads dotenv, reads `PORT` with a fallback of 4000 and calls `createApp().listen(...)`. The factory builds the app separately.  
   [server/src/index.ts](../server/src/index.ts#L1-L7) · `createApp().listen` • [server/src/app.ts](../server/src/app.ts#L29-L49) · `createApp`

6. **What does Express middleware do here?**  
   Each step can prepare a request, end it or call `next()`. JSON and cookie parsers run before the routers, so handlers can use `req.body` and `req.cookies`.  
   [server/src/app.ts](../server/src/app.ts#L29-L47) · `createApp`

7. **How does Express build the full URL for the nearby search?**  
   The app mounts the reports router at `/api/reports`. That router registers GET `/nearby`. Together they handle GET `/api/reports/nearby`.  
   [server/src/app.ts](../server/src/app.ts#L42-L47) · `createApp` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L65-L80) · `reportRoutes`

8. **Why do the named report routes come before `/:code`?**  
   Express tries matching routes in order. Registering `/mine` and `/nearby` first prevents the code handler from treating those words as tracking codes.  
   [server/src/routes/reports.ts](../server/src/routes/reports.ts#L64-L94) · `reportRoutes`

9. **What happens if somebody sends broken JSON or requests an unknown API route?**  
   A parse failure returns 400 with “Invalid JSON”. The API fallback sends 404 with “Not found”. Both use an `error` field. Unexpected server failures get a generic 500 response.  
   [server/src/app.ts](../server/src/app.ts#L15-L27) · `handleError, notFound`

10. **Why can a built site open a tracking link on a fresh page load?**  
   Outside test mode, if the built index exists, Express serves static files and sends that index for remaining GET paths. React Router then selects the page. API and upload fallbacks run first.  
   [server/src/app.ts](../server/src/app.ts#L48-L67) · `createApp` • [client/src/App.tsx](../client/src/App.tsx) · `App`

## Data and store

11. **What does seeding actually change?**  
   The seed hashes three passwords, creates 51 supporters who cannot sign in and copies the sample photos. `replaceDatabase` clears all six tables with `DELETE FROM`. It inserts the sample users, 16 reports, their history, support rows and Amra’s notifications.  
   [server/data/seed.json](../server/data/seed.json#L2-L27) • [server/scripts/seed.ts](../server/scripts/seed.ts#L33-L115) · `seedDatabase, replaceDatabase`

12. **Why does the newest demo report always look recent?**  
   The seed calculates one offset that places the newest report an hour before seeding. It shifts creation, history and repair dates together, preserving repair durations.  
   [server/scripts/seed.ts](../server/scripts/seed.ts#L33-L74) · `seedDatabase, shift`

13. **Why can’t another request run between the hourly count and the insert?**  
   `better-sqlite3` is synchronous. Each call finishes before JavaScript runs the next line. `addReport` has no `await` between counting reports and saving the new row. In one Express process the next request sees the updated count.  
   [server/src/database/store.ts](../server/src/database/store.ts#L9-L15) · `countRows` • [server/src/database/store.ts](../server/src/database/store.ts#L82-L98) · `addReport`

14. **What happens if SQLite throws an error while saving a report?**  
   The upload helper catches the error and calls `next(error)`. Express runs `handleError`, which logs the error and returns 500 with “Internal server error”.  
   [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L73-L82) · `withPhoto` • [server/src/app.ts](../server/src/app.ts#L19-L27) · `handleError`

15. **What happens if the server stops while saving a report or photo?**  
   The store inserts the report and its first history entry separately. If the server stops between them, the report can remain without its history. For a photo, the server writes a hidden file first. It renames the file only when the write finishes.  
   [server/src/database/store.ts](../server/src/database/store.ts#L98-L104) · `addReport` • [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L28-L46) · `saveCleanPhoto`

16. **How do two simultaneous registrations avoid creating the same email twice?**  
   The route trims and lowercases the email. After hashing the password, it calls `addUser`. `addUser` checks the email and inserts the user without an `await` between those steps. In one Express process, the next check finds the saved email and the route returns 409.  
   [server/src/validation/validation.ts](../server/src/validation/validation.ts#L65-L67) · `normalizeEmail` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L31-L54) · `authRoutes` • [server/src/database/store.ts](../server/src/database/store.ts#L59-L64) · `addUser` • [server/src/database/store.ts](../server/src/database/store.ts#L37-L41) · `insertUser`

17. **How is a tracking code different from a report ID?**  
   The store gives each new report a UUID for its `id`. The public tracking code starts with `CF-` followed by six random uppercase letters or digits. If `findReport` finds that code in SQLite, `addReport` tries another one.  
   [server/src/database/store.ts](../server/src/database/store.ts#L66-L71) · `trackingCode` • [server/src/database/store.ts](../server/src/database/store.ts#L89-L98) · `addReport` • [server/src/database/store.ts](../server/src/database/store.ts#L17-L19) · `findReport`

## Auth and security

18. **Walk through what happens when Amra signs in.**  
   The form validates the fields and sends email, password and portal to POST `/api/auth/login`. The server checks the failure counter, password and role, sets a cookie and returns a public user. React saves that user in context and navigates.  
   [client/src/components/AuthForm.tsx](../client/src/components/AuthForm.tsx) · `AuthForm, handleSubmit` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L60-L90) · `authRoutes` • [server/src/auth/auth.ts](../server/src/auth/auth.ts#L44-L53) · `signIn`

19. **Why use scrypt and a salt?**  
   Scrypt makes each password guess cost time and memory. A fresh 16-byte random salt makes equal passwords produce different stored hashes. Verification uses the saved salt to derive the key again.  
   [server/src/auth/auth.ts](../server/src/auth/auth.ts#L7-L23) · `hashPassword, verifyPassword`

20. **Why use one generic login error?**  
   “Email or password is incorrect” gives the same 401 response for unknown emails and wrong passwords. The server also runs scrypt with a fallback salt for unknown users to reduce timing clues.  
   [server/src/routes/auth.ts](../server/src/routes/auth.ts#L71-L79) · `authRoutes` • [server/src/auth/auth.ts](../server/src/auth/auth.ts#L17-L23) · `verifyPassword`

21. **How does the server compare passwords?**  
   It derives a 64-byte key and compares it with the stored hash using `timingSafeEqual`. The comparison avoids stopping early on the first different byte.  
   [server/src/auth/auth.ts](../server/src/auth/auth.ts#L17-L23) · `verifyPassword`

22. **Why keep the session ID in an HttpOnly cookie?**  
   The browser sends it with requests while page JavaScript cannot read it directly. The cookie also uses `SameSite=Lax` and gains `Secure` when `NODE_ENV` is `production`.  
   [server/src/auth/auth.ts](../server/src/auth/auth.ts#L36-L53) · `createSessions, signIn` • [client/src/api.ts](../client/src/api.ts) · `request`

23. **What happens to an old session after a new sign-in or a logout?**  
   Sign-in removes the session identified by the incoming cookie and issues a new random 32-byte ID. Logout deletes that session and clears the cookie. A session also expires after eight hours.  
   [server/src/auth/auth.ts](../server/src/auth/auth.ts#L8-L74) · `signIn, signOut, loadUser`

24. **Can a resident become staff by changing the portal field?**  
   The server checks the stored role after verifying the password. A mismatch returns 403 with “This account cannot sign in here”. Registration always assigns `resident`.  
   [server/src/routes/auth.ts](../server/src/routes/auth.ts#L40-L49) · `authRoutes` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L71-L86) · `authRoutes`

25. **What does the login lockout count?**  
   Five failures for the same address and normalized email block that pair for the rest of a 15-minute window. A wrong portal counts too. Success clears the pair. A separate counter blocks the address after 20 failures across emails. Both limits return 429.  
   [server/src/routes/auth.ts](../server/src/routes/auth.ts#L14-L29) · `authRoutes, recordFailure, isLocked` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L67-L86) · `authRoutes` • [server/src/auth/limiter.ts](../server/src/auth/limiter.ts#L4-L32) · `createLimiter`

26. **When do protected routes return 401 or 403?**  
   A missing signed-in user gets 401, “Please sign in”. A signed-in user with the wrong role gets 403. Checking for a user first lets the role checks safely read `req.user.role`.  
   [server/src/auth/auth.ts](../server/src/auth/auth.ts#L76-L93) · `requireUser, requireResident, requireAdmin`

27. **Which registration rules run on the server?**  
   A trimmed name needs 2–60 characters. The email must match the format check and fit in 254 characters. A password needs 8–72 characters, a letter and a digit.  
   [server/src/validation/validation.ts](../server/src/validation/validation.ts#L69-L85) · `registrationError` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L31-L38) · `authRoutes`

28. **Which identity fields leave the server?**  
   The account response contains ID, name, email, role and creation date. Reports expose counts. Signed-in viewers also get `isMine`, `supportedByMe` and `stillBrokenByMe`. Staff can see who changed a status. The author ID and voter lists stay private.  
   [server/src/auth/auth.ts](../server/src/auth/auth.ts#L25-L29) · `publicUser` • [server/src/reports/publicReport.ts](../server/src/reports/publicReport.ts#L5-L32) · `publicReport`

## Reports, tracking and Me too

29. **Walk through what happens when Amra submits a report with a photo.**  
   On step four the form sends the fields and photo as `FormData`. Express checks the resident session. Multer reads the file into memory. The server checks and cleans the photo, validates the fields and saves the report with a pending photo. A new report gets 201 and a tracking code.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `submit` • [client/src/api.ts](../client/src/api.ts) · `createReport, withPhoto` • [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L50-L83) · `withPhoto` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L37-L62) · `createReport` • [server/src/database/store.ts](../server/src/database/store.ts#L73-L104) · `addReport`

30. **What stops someone from submitting a pin outside Sarajevo?**  
   The server requires finite numeric coordinates within latitude 43.82–43.88 and longitude 18.30–18.45. It converts multipart strings to numbers. JSON must already contain numbers.  
   [server/src/routes/reports.ts](../server/src/routes/reports.ts#L12-L16) · `coordinate` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L37-L46) · `createReport` • [server/src/validation/validation.ts](../server/src/validation/validation.ts#L16-L23) · `reportLocationError`

31. **Which report text and categories are valid?**  
   After trimming, a title needs 5–80 characters and a description needs 10–1000. Both must pass the word checks in question 107. The category must be `roads`, `garbage`, `streetlights` or `accessibility`.  
   [server/src/validation/validation.ts](../server/src/validation/validation.ts#L4-L53) · `reportError, reportLocationError`

32. **Could a client create an already fixed report?**  
   The route takes the author from the session. The store sets `open` and creates the first note, “Report received”. There are no support rows yet. Sending a different status in the body has no effect.  
   [server/src/routes/reports.ts](../server/src/routes/reports.ts#L48-L53) · `createReport` • [server/src/database/store.ts](../server/src/database/store.ts#L89-L104) · `addReport`

33. **How does the server choose a neighborhood?**  
   The server estimates distances north and east in metres. It scales longitude by the cosine of the mean latitude. It picks the nearest of 35 centers. This gives an approximate neighborhood.  
   [server/src/reports/neighborhoods.ts](../server/src/reports/neighborhoods.ts#L41-L63) · `distanceMeters, nearestNeighborhood`

34. **When does “Already reported nearby?” appear?**  
   Step two has a pin from step one. Choosing a category requests nearby reports. The API returns open and in-progress reports in that category up to 150 metres away.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportForm` • [client/src/components/NearbyReports.tsx](../client/src/components/NearbyReports.tsx) · `NearbyReports` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L65-L80) · `reportRoutes`

35. **How does the hourly limit handle simultaneous reports?**  
   `addReport` counts rows for this `authorId` with `createdAt` later than one hour ago. The count and insert run synchronously. Once ten rows qualify, the route returns 429 for a new report. The limit survives a restart because SQLite keeps the rows.  
   [server/src/database/store.ts](../server/src/database/store.ts#L82-L98) · `addReport` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L48-L59) · `createReport` • [server/test/reports.test.ts](../server/test/reports.test.ts#L228-L247)

36. **What happens when someone types a lowercase tracking code?**  
   The form accepts either case and navigates with an uppercase code. The API also uppercases the lookup. An unknown code returns 404 with “No report with this tracking code”.  
   [client/src/pages/TrackPage.tsx](../client/src/pages/TrackPage.tsx) · `TrackingForm, track` • [server/src/validation/validation.ts](../server/src/validation/validation.ts#L60-L63) · `normalizeCode` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L90-L94) · `reportRoutes` • [server/src/reports/publicReport.ts](../server/src/reports/publicReport.ts#L3-L6) · `reportNotFound`

37. **Walk through what happens when Emir presses Me too.**  
   The button updates its count and pressed state right away. The client sends POST to add a row to `supports` or DELETE to remove it. The server checks permissions and returns the saved count. On failure the button restores its old state and shows the error.  
   [client/src/components/MeTooButton.tsx](../client/src/components/MeTooButton.tsx) · `toggle` • [client/src/api.ts](../client/src/api.ts) · `setSupport` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L107-L121) · `changeSupport` • [server/src/database/store.ts](../server/src/database/store.ts#L182-L191) · `setSupport`

38. **Which requests are safe to repeat?**  
   `setSupport` deletes any row for that user and report first. It adds one row only for POST. Repeating DELETE leaves none for that pair. A report retry returns the original report when the same author reuses a `requestId`. A fresh form gets a new ID.  
   [server/src/database/store.ts](../server/src/database/store.ts#L182-L191) · `setSupport` • [server/src/database/store.ts](../server/src/database/store.ts#L73-L80) · `addReport` • [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportForm`

39. **Why can’t Amra support her own report?**  
   The button reads `isMine` and disables “Your report”. The store also compares the author and user IDs. The route returns 403 if the author tries to add support.  
   [client/src/components/MeTooButton.tsx](../client/src/components/MeTooButton.tsx) · `MeTooButton` • [server/src/database/store.ts](../server/src/database/store.ts#L182-L191) · `setSupport` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L107-L118) · `changeSupport`

40. **Why does My reports start with three reports for Amra and none for Emir?**  
   Amra wrote three of the sample reports. Emir wrote none. The API selects reports whose `authorId` matches the current user and orders them newest first. Supporting a report leaves its author unchanged.  
   [server/data/seed.json](../server/data/seed.json#L10-L26) • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L82-L88) · `reportRoutes` • [server/test/reports.test.ts](../server/test/reports.test.ts#L323-L336) • [client/src/pages/AccountPage.tsx](../client/src/pages/AccountPage.tsx) · `AccountPage`

## Admin

41. **How does the staff queue decide what comes first?**  
   The route loads the reports and adds support counts. JavaScript’s `Array.sort` puts Open first, then In progress, then Fixed. Within a status, more support comes first. The oldest report wins a tie.  
   [server/src/routes/admin.ts](../server/src/routes/admin.ts#L45-L54) · `adminRoutes` • [server/src/validation/validation.ts](../server/src/validation/validation.ts#L4-L6) · `statuses`

42. **Where are queue filters applied?**  
   The API accepts both status and category and rejects invalid values. The page requests all statuses in the selected category, then filters by status locally so it can count each tab.  
   [server/src/routes/admin.ts](../server/src/routes/admin.ts#L36-L54) · `adminRoutes` • [client/src/components/admin/ReportQueue.tsx](../client/src/components/admin/ReportQueue.tsx) · `ReportQueue, reportsFor`

43. **Walk through what happens when an admin marks a report Fixed.**  
   The panel sends a PATCH with a note and an optional after photo. The store sets `fixedAt`, clears Still broken votes, adds history and sends notifications in separate steps. The queue replaces the row and reloads the server order. The dashboard refreshes its counts.  
   [client/src/components/admin/StatusUpdatePanel.tsx](../client/src/components/admin/StatusUpdatePanel.tsx) · `submit` • [client/src/components/admin/ReportQueue.tsx](../client/src/components/admin/ReportQueue.tsx) · `save` • [server/src/routes/admin.ts](../server/src/routes/admin.ts#L56-L79) · `changeStatus` • [server/src/database/store.ts](../server/src/database/store.ts#L106-L130) · `updateReportStatus, applyStatusChange`

44. **Must every report pass through In progress?**  
   Staff may choose any different status. The panel suggests the next one. `updateReportStatus` reads the current row before changing it. If two identical updates arrive together, the second sees the new status and skips the change. Only one history entry is added.  
   [client/src/components/admin/StatusUpdatePanel.tsx](../client/src/components/admin/StatusUpdatePanel.tsx) · `StatusUpdatePanel` • [server/src/database/store.ts](../server/src/database/store.ts#L124-L130) · `updateReportStatus`

45. **What does the citizen see from a staff update?**  
   A public note needs 3–200 characters after trimming. History records the status, timestamp and note. The tracking page displays them in order without adding a staff name.  
   [server/src/routes/admin.ts](../server/src/routes/admin.ts#L56-L76) · `changeStatus` • [server/src/database/store.ts](../server/src/database/store.ts#L106-L122) · `applyStatusChange` • [client/src/components/ReportHistory.tsx](../client/src/components/ReportHistory.tsx) · `ReportHistory`

46. **What happens if the repair fails and staff reopen the report?**  
   The store sets `fixedAt` to `null` and clears votes. History and the after photo stay. The API still sends the photo path. The tracking page shows that photo again when the status returns to Fixed.  
   [server/src/database/store.ts](../server/src/database/store.ts#L106-L122) · `applyStatusChange` • [server/src/reports/publicReport.ts](../server/src/reports/publicReport.ts#L12-L25) · `publicReport` • [client/src/components/ReportPhotos.tsx](../client/src/components/ReportPhotos.tsx) · `ReportPhotos`

47. **Why does saving return the queue to All?**  
   The updated row might disappear under the previous status filter. Returning to All keeps the row available so its Update button can regain focus and a polite message can announce the change.  
   [client/src/components/admin/ReportQueue.tsx](../client/src/components/admin/ReportQueue.tsx) · `save` • [client/src/components/admin/AdminReportRow.tsx](../client/src/components/admin/AdminReportRow.tsx) · `AdminReportRow`

## Photos

48. **Why are there two functions named `withPhoto`?**  
   The client helper builds FormData only when a file exists. The server helper runs Multer, validates the file and calls the route’s save function. A request without a file can use JSON.  
   [client/src/api.ts](../client/src/api.ts) · `withPhoto` • [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L50-L83) · `withPhoto`

49. **What is checked before the upload starts?**  
   The browser checks for a nonempty JPEG, PNG or WebP file of at most 3 × 1024 × 1024 bytes. It shows a local preview and releases the temporary URL when the file changes or the form closes.  
   [client/src/components/photoError.ts](../client/src/components/photoError.ts) · `photoError` • [client/src/components/PhotoInput.tsx](../client/src/components/PhotoInput.tsx) · `PhotoInput`

50. **Why check magic bytes?**  
   A filename or browser MIME type can be wrong. The server reads up to 12 header bytes and recognizes JPEG, PNG or WebP signatures. A matching header alone cannot prove that the whole image is valid.  
   [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L18-L26) · `imageExtension`

51. **How does an uploaded file get its public name?**  
   Multer holds one file of up to 3 MB in memory. The server checks the bytes, strips metadata and chooses a random UUID plus the detected extension. It writes a hidden file and renames it when complete. The URL starts with `/uploads/`.  
   [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L28-L70) · `withPhoto, saveCleanPhoto`

52. **What if an admin attaches an after photo to an In progress update?**  
   The route returns 400 with “An after photo can only be added when marking fixed”. The upload helper removes the file in its `finally` block when no report was saved.  
   [server/src/routes/admin.ts](../server/src/routes/admin.ts#L56-L67) · `changeStatus` • [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L56-L71) · `save`

53. **Why can the browser cache photos for a year?**  
   Each new file gets a unique URL. Express marks these files immutable for a year and sets `X-Content-Type-Options` to `nosniff`. Anyone with the URL can request the photo.  
   [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L28-L46) · `saveCleanPhoto` • [server/src/app.ts](../server/src/app.ts#L51-L58) · `createApp`

## City status

54. **How are the overview tiles and neighborhood rows calculated?**  
   The route reads all reports with `db.prepare('SELECT * FROM reports').all()`. It counts each status across the city and within each group. Every category appears. A neighborhood appears only if it has reports.  
   [server/src/routes/status.ts](../server/src/routes/status.ts#L13-L43) · `statusRoutes` • [server/src/reports/reportStats.ts](../server/src/reports/reportStats.ts#L6-L12) · `statusCounts`

55. **How do we calculate average repair time?**  
   For currently fixed reports with a repair date, subtract creation time from repair time, convert milliseconds to days and average the results. The function rounds to one decimal place.  
   [server/src/reports/reportStats.ts](../server/src/reports/reportStats.ts#L14-L23) · `avgDaysToFix`

56. **Is an average of zero the same as having no repairs?**  
   A very fast repair can round to zero. Without any timed repairs, City status receives `null` and displays “No fixes yet”. The reports endpoint substitutes 0, so its stats lose that distinction.  
   [server/src/reports/reportStats.ts](../server/src/reports/reportStats.ts#L14-L23) · `avgDaysToFix` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L22-L35) · `reportRoutes` • [client/src/pages/StatusPage.tsx](../client/src/pages/StatusPage.tsx) · `Overview`

57. **Which reports count as fixed in the last 30 days?**  
   The report must still be fixed and its repair timestamp must fall between now minus 30 days and now, including both endpoints. Reopened reports drop out.  
   [server/src/routes/status.ts](../server/src/routes/status.ts#L13-L19) · `statusRoutes`

58. **Can an In progress report appear in Most supported open problems?**  
   Yes. The route keeps open and in-progress reports and adds their support counts. JavaScript’s `Array.sort` ranks the rest by most support, newest first on a tie. The route sends the public fields of up to five reports.  
   [server/src/routes/status.ts](../server/src/routes/status.ts#L32-L37) · `statusRoutes`

## Client and React

59. **What mounts the React application?**  
   `createRoot` finds the root element and renders the app. `BrowserRouter` from `react-router` wraps the language, session and toast providers. Pages can read these shared values.  
   [client/src/main.tsx](../client/src/main.tsx) · `createRoot` • [client/src/App.tsx](../client/src/App.tsx) · `App`

60. **Why do category filters change the pins and cards but leave the home statistics alone?**  
   Home loads all reports after the session check. It filters them in the browser for the list and the map. The stats strip uses the original response. Sending a category filter to the API would also narrow the statistics.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `HomePage, filterBy` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L22-L35) · `reportRoutes`

61. **How does support survive switching home filters?**  
   The button sends the saved count back to its parent. Home creates a new reports array and updates only the matching code, so a card that reappears gets the saved count.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `updateSupport` • [client/src/components/MeTooButton.tsx](../client/src/components/MeTooButton.tsx) · `toggle`

62. **How do we avoid showing a slow result for an old pin?**  
   The form keys the nearby component by coordinates and category. The effect cleanup marks the old request inactive, so its response cannot replace the new suggestions.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportForm` • [client/src/components/NearbyReports.tsx](../client/src/components/NearbyReports.tsx) · `NearbyReports` • [client/src/useFetch.ts](../client/src/useFetch.ts) · `useFetch`

63. **How do the character counters agree with submission checks?**  
   Both use trimmed length and the limits in `reportFields`. On step three, Next checks the fields in order and focuses the first one with a problem.  
   [client/src/components/ReportDetails.tsx](../client/src/components/ReportDetails.tsx) · `TextField` • [client/src/components/reportFields.ts](../client/src/components/reportFields.ts) · `reportFields, reportFieldError` • [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `next`

## Routing and auth context

64. **What restores sign-in after a reload?**  
   AuthProvider starts in a loading state and calls GET `/api/auth/me`. A valid session supplies the public user. An absent or expired session returns 200 with `user: null`.  
   [client/src/auth/AuthProvider.tsx](../client/src/auth/AuthProvider.tsx) · `AuthProvider` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L92-L94) · `authRoutes`

65. **Which pages use the role guard?**  
   App wraps `/account` for residents and `/admin` for admins. The guard waits for the session check and redirects the wrong role to the relevant sign-in page. The server checks permissions independently.  
   [client/src/App.tsx](../client/src/App.tsx) · `App` • [client/src/auth/RequireAuth.tsx](../client/src/auth/RequireAuth.tsx) · `RequireAuth`

66. **Why can a signed-out visitor open `/report`?**  
   The page shows an explanation and a sign-in link with `next=/report`. The login form allows an internal return path. Staff go to `/admin` and new registrations go to `/account`.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportPage` • [client/src/components/AuthForm.tsx](../client/src/components/AuthForm.tsx) · `AuthForm, handleSubmit`

67. **Why can a tab show the previous user after an account switch?**  
   Tabs share a cookie, but each tab holds its own React state. Signing in elsewhere can change the cookie without changing the name on this page. Reloading calls `getMe` to read the current account. A protected request that gets a 401 clears this tab’s user.  
   [client/src/auth/AuthProvider.tsx](../client/src/auth/AuthProvider.tsx) · `AuthProvider` • [client/src/api.ts](../client/src/api.ts) · `request`

## Map and MapLibre

68. **What is a vector map?**  
   A tile describes features such as road lines and building outlines. The browser draws them using style rules. CityFix can recolor major roads and use each building’s height to draw it in 3D.  
   [client/src/map/mapStyle.ts](../client/src/map/mapStyle.ts) · `applyMapStyle, addBuildings`

   **Why MapLibre and OpenFreeMap?**  
   MapLibre draws the map in the browser. OpenFreeMap provides free light (Positron) and dark styles and vector tiles without an API key. We keep the credits for OpenFreeMap, OpenMapTiles and OpenStreetMap visible.  
   [client/src/map/BaseMap.tsx](../client/src/map/BaseMap.tsx) · `BaseMap`

69. **How do clusters and HTML markers stay in sync?**  
   The same filtered reports feed the cards and a GeoJSON source. MapLibre groups nearby points and draws a circle and count for each cluster. After each render we check the loaded points, reuse one HTML button per visible unclustered report ID and remove buttons that no longer belong on screen.  
   [client/src/map/clusters.ts](../client/src/map/clusters.ts) · `addReportLayers, syncReports, reportsToGeoJSON, syncMarkers`

   **What does Show on map do?**  
   Home selects the report, opens its details card and scrolls to the map. The camera moves to its coordinates at zoom 16, where clusters have split into pins. Recenter restores the Sarajevo view at zoom 14.3.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `showOnMap` • [client/src/components/CityMap.tsx](../client/src/components/CityMap.tsx) · `HomeReports`

70. **Why does the track page popup use `textContent`?**  
   A resident could type HTML in a report title. Assigning it to `textContent` displays the characters literally, so the browser cannot turn them into elements or run an event handler. We pass the finished nodes to MapLibre with `setDOMContent`.  
   [client/src/map/pins.ts](../client/src/map/pins.ts) · `openReport`

71. **What if GPS responds after a resident chooses a neighborhood?**  
   A manual choice increments a request counter. The GPS callback checks its original number and ignores an outdated response. The chosen pin stays in place.  
   [client/src/components/LocationPicker.tsx](../client/src/components/LocationPicker.tsx) · `locate, placePin`

72. **How does the map handle reduced motion?**  
   CSS stops the pulse rings when the device requests reduced motion. Before moving to a report, zooming into a cluster or recentering, we check the same preference and use `jumpTo` to change the view immediately.  
   [client/src/map/view.ts](../client/src/map/view.ts) · `moveMap` • [client/src/index.css](../client/src/index.css) · `prefers-reduced-motion`

   **What happens when the map column changes size?**  
   A wrapping header or a different column width can resize the map without a window resize. MapLibre observes its container and adjusts the canvas. React keeps the same map until the component unmounts, then calls `remove()`.  
   [client/src/map/BaseMap.tsx](../client/src/map/BaseMap.tsx) · `BaseMap`

   **What happens if the map cannot start?**  
   The pages import the map directly. In `BaseMap`, a `try/catch` handles startup failures such as missing WebGL. A map error listener handles missing styles, tile source failures and offline errors. Residents can still use the list or select a neighborhood.  
   [client/src/map/BaseMap.tsx](../client/src/map/BaseMap.tsx) · `LocalizedMap` • [client/src/components/PickerMap.tsx](../client/src/components/PickerMap.tsx) · `PickerMap`

## Global CSS and CSS Modules

73. **How do category buttons and map pins stay consistent?**  
   Each category has a `glyph` for the SVG path and a `tone` for its color. The chip sets `data-tone` in JSX. The pin sets `button.dataset.tone`. The same CSS rules read both. Pins keep their neon palette with a dark centre in both themes, so they stand out on the light map too.  
   [client/src/categories.ts](../client/src/categories.ts) · `categories` • [client/src/components/CategoryChip.tsx](../client/src/components/CategoryChip.tsx) · `CategoryIcon, CategoryChip` • [client/src/map/pins.ts](../client/src/map/pins.ts) · `createPin` • [client/src/index.css](../client/src/index.css)

74. **What changes between a desktop and a smaller screen?**  
   The home page uses a two-column grid at a minimum width of 1024 px and a minimum height of 40rem. In smaller windows the map and list stack. The map gets 60% of the viewport height with a minimum of 16rem.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `HomePage` • [client/src/pages/HomePage.module.css](../client/src/pages/HomePage.module.css) · `.dashboard, .mapRegion`

75. **How does City status draw bars without a chart library?**  
   Each segment is a div whose width is its count divided by the category total, times 100 percent. Empty categories use zero width. Labels below the bar stay readable even for tiny segments.  
   [client/src/pages/StatusPage.tsx](../client/src/pages/StatusPage.tsx) · `CategoryBar`

## Accessibility

76. **How can a keyboard user skip a long navigation bar or the map?**  
   Tab reveals “Skip to content”. It points to the main element, which has `tabIndex={-1}` so it can take focus. On Home, “Skip map to recent reports” points to the search input above the list.  
   [client/src/App.tsx](../client/src/App.tsx) · `App` • [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `HomePage`

77. **Can a resident submit a report without clicking the map?**  
   Yes. Choosing a neighborhood places the pin at its center and announces the coordinates. Category buttons, text fields and Submit report are keyboard controls. The photo is optional.  
   [client/src/components/LocationPicker.tsx](../client/src/components/LocationPicker.tsx) · `LocationPicker, placePin` • [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportForm`

78. **How do screen readers get the category chart data?**  
   The visual bars are hidden from assistive technology. A visually hidden table provides the same counts with a caption and row and column headers.  
   [client/src/pages/StatusPage.tsx](../client/src/pages/StatusPage.tsx) · `CategoryChart`

79. **How do people notice errors or changes without relying on color?**  
   Fields connect labels and help text to inputs, mark invalid values and use alerts. Status chips print words. Me too exposes `aria-pressed` so the current choice is available to assistive technology.  
   [client/src/components/Field.tsx](../client/src/components/Field.tsx) · `Field` • [client/src/components/StatusChip.tsx](../client/src/components/StatusChip.tsx) · `StatusChip` • [client/src/components/MeTooButton.tsx](../client/src/components/MeTooButton.tsx) · `MeTooButton`

80. **How does CityFix respect reduced motion?**  
   CSS disables animations and transitions across the app. Try turning on reduced motion and selecting **Show on map**. The view should change immediately and the pins should stay still.  
   [client/src/map/view.ts](../client/src/map/view.ts) · `moveMap` • [client/src/index.css](../client/src/index.css) · `prefers-reduced-motion`

## Testing

81. **Why do tests use `createApp` instead of importing the listening server?**  
   Supertest sends requests to a fresh Express app without relying on port 4000. Each new app has fresh sessions and login counters. The helper supplies a temporary uploads folder. Under the Node test runner, `database.ts` opens `server/data/cityfix-test.db`.  
   [server/src/app.ts](../server/src/app.ts#L29-L47) · `createApp` • [server/test/helpers.ts](../server/test/helpers.ts#L38-L46) · `restartApp` • [server/src/database/database.ts](../server/src/database/database.ts#L4-L7) · `testing`

82. **How are test data isolated?**  
   The helper seeds SQLite once per test file and takes a snapshot with hashed passwords. Before each case it restores those rows, clears temporary uploads and creates a fresh app. The final hook removes the temporary directory.  
   [server/test/helpers.ts](../server/test/helpers.ts#L38-L67) · `before, beforeEach, after` • [server/test/database.ts](../server/test/database.ts#L8-L48) · `snapshot` • [server/scripts/seed.ts](../server/scripts/seed.ts#L76-L115) · `replaceDatabase`

83. **How can a test check an eight-hour expiry without waiting eight hours?**  
   Node’s mock timers control Date. The test signs in, advances the clock eight hours, replays the cookie and expects a null user.  
   [server/test/helpers.ts](../server/test/helpers.ts#L100-L106) · `login, cookie` • [server/test/auth.test.ts](../server/test/auth.test.ts#L163-L168) · `test`

84. **How do tests catch accidental leaks of private fields?**  
   `checkResponse` searches response text for keys such as `passwordHash`, `authorId`, `requestId` and `byId`. For an error it also checks that the body contains just one nonempty error string.  
   [server/test/helpers.ts](../server/test/helpers.ts#L73-L80) · `checkResponse`

85. **How would you demonstrate that two support requests cannot count twice?**  
   The support test sends two POST requests for the same user and code with `Promise.all`. Both must return the same single increase. Repeated DELETE requests must preserve another resident’s support.  
   [server/test/helpers.ts](../server/test/helpers.ts#L112-L114) · `supportReport` • [server/test/reports.test.ts](../server/test/reports.test.ts#L390-L408) · `test` • [server/src/database/store.ts](../server/src/database/store.ts#L182-L191) · `setSupport`

## Tooling, lint and build

86. **How do the two development servers communicate?**
   Run `npm run dev:backend` and `npm run dev:frontend` in separate terminals. The optional `npm run dev` starts both with concurrently. Vite serves React on port 5180 and forwards `/api` and `/uploads` to Express on port 4000. Only Express opens SQLite. See the [request flow](ARCHITECTURE.md).
   [package.json](../package.json) · `scripts.dev` • [server/package.json](../server/package.json#L9-L11) · `scripts.dev` • [client/vite.config.ts](../client/vite.config.ts) · `defineConfig`

87. **What does `npm run lint` check in each package?**  
   The root script runs `tsc --noEmit` on the server first. It checks types and unused code without writing JavaScript. Then oxlint checks the client, including React Hook rules. The client type check runs during the build.  
   [package.json](../package.json) · `scripts.lint` • [server/package.json](../server/package.json#L14-L17) · `scripts.lint` • [server/tsconfig.json](../server/tsconfig.json#L2-L10) • [client/package.json](../client/package.json) · `scripts.lint` • [client/.oxlintrc.json](../client/.oxlintrc.json)

88. **What is the difference between building and starting?**  
   The build checks the client with `tsc -b` and bundles it into `client/dist` with Vite. `npm start` runs Express through `tsx`. At startup Express looks for the built index before adding the page routes.  
   [client/package.json](../client/package.json) · `scripts.build` • [server/package.json](../server/package.json#L9-L12) · `scripts.start` • [server/src/app.ts](../server/src/app.ts#L60-L67) · `createApp`

## Notifications, Still broken and Bosnian

89. **When does a resident get a notification?**  
   A status change notifies the author and supporters. A resident reopening a report also alerts staff. The server skips the person who made the change and disabled demo users. Removing a pending photo sends the author a separate notice.  
   [server/src/notifications/notifications.ts](../server/src/notifications/notifications.ts#L34-L58) · `notifyStatusChange, notifyPhotoRemoval` • [server/src/database/store.ts](../server/src/database/store.ts#L106-L145) · `applyStatusChange, reviewReportPhoto`

90. **How does the bell stay up to date without WebSockets?**  
   The signed-in bell checks the inbox when it mounts, when the path changes and every 60 seconds. It skips a check if the tab is hidden. A new message can take a minute to appear. When the panel opens, `markNotificationsRead` changes `read` from 0 to 1 for that user’s unread messages.  
   [client/src/components/NotificationBell.tsx](../client/src/components/NotificationBell.tsx) · `NotificationBell` • [server/src/routes/notifications.ts](../server/src/routes/notifications.ts#L12-L26) · `notificationRoutes` • [server/src/database/store.ts](../server/src/database/store.ts#L178-L180) · `markNotificationsRead`

91. **Why can the author reopen a report alone, but others need two votes?**  
   The author can confirm the repair failed. Requiring two other residents to agree prevents one mistaken click from reopening it. The first vote from another resident adds a row to `stillBrokenVotes`. A repeat from that resident changes nothing. A vote from a second resident reopens the report and clears its votes.  
   [server/src/database/store.ts](../server/src/database/store.ts#L147-L164) · `markStillBroken` • [server/src/database/store.ts](../server/src/database/store.ts#L106-L121) · `applyStatusChange` • [server/src/database/database.ts](../server/src/database/database.ts#L60-L64) · `stillBrokenVotes`

92. **How does the Bosnian translation work?**  
   The English sentence is the dictionary key. In Bosnian mode `t` looks up the translation and fills placeholders such as `{name}`. A missing key leaves the English sentence in place. The same lookup works for known server errors.  
   [client/src/i18n/LanguageProvider.tsx](../client/src/i18n/LanguageProvider.tsx) · `LanguageProvider` • [client/src/i18n/useLanguage.ts](../client/src/i18n/useLanguage.ts) · `useT` • [client/src/i18n/bs.ts](../client/src/i18n/bs.ts)

93. **Why are numbers and dates formatted with `hr-BA` in Bosnian mode?**  
   During testing, Chrome showed some relative times in English with the Bosnian locale. `hr-BA` gives the expected wording for these times. Dates use numbers because Croatian and Bosnian month names differ.  
   [client/src/i18n/LanguageProvider.tsx](../client/src/i18n/LanguageProvider.tsx) · `locale`

94. **Why does translation help accessibility and social responsibility?**  
   Residents can read the reporting steps in Bosnian or English. The provider also sets `lang` on the HTML element. That helps a screen reader choose the right pronunciation.  
   [client/src/i18n/LanguageProvider.tsx](../client/src/i18n/LanguageProvider.tsx) · `LanguageProvider` • [client/src/components/NavBar.tsx](../client/src/components/NavBar.tsx) · `LanguageSwitch`

## Photo privacy

95. **Why does CityFix strip EXIF from photos?**  
   A phone can record the exact GPS position, time, phone model and owner's name inside a photo. Anyone who downloads a public report or repair photo could read those details. The server removes EXIF before saving the file. The report's map pin stays public.  
   [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L28-L61) · `withPhoto, saveCleanPhoto` • [server/src/uploads/stripMetadata.ts](../server/src/uploads/stripMetadata.ts#L1-L8) · `stripMetadata`

96. **How does the JPEG marker walk work?**  
   After the opening marker, we read each header's marker and two-byte length. The length includes its own two bytes, so we know where the header ends. We skip APP1 through APP15 and comments, keep APP0 and the image headers, and copy each compressed scan unchanged. A progressive JPEG can have several scans with headers between them.  
   [server/src/uploads/stripMetadata.ts](../server/src/uploads/stripMetadata.ts#L10-L66) · `stripJpeg, isFrameMarker, findScanEnd`

97. **Why can we do this without an image library?**  
   The formats store metadata in labeled sections with known lengths. Node's `Buffer` can read those lengths and copy the sections we keep without decoding or recompressing the pixels. For WebP we also update the file size and clear the EXIF and XMP flags.  
   [server/src/uploads/stripMetadata.ts](../server/src/uploads/stripMetadata.ts#L3-L120) · `stripMetadata, stripJpeg, stripPng, stripWebp`

98. **How did you check that CityFix is accessible?**  
   The team ran Lighthouse and axe, checked keyboard focus and tested narrow layouts. The audit records Lighthouse scores of 100 and zero axe violations on the tested screens. Manual checks still matter. For example, the map view buttons moved above the map because they could cover a pin on a phone.  
   [docs/ACCESSIBILITY.md](../docs/ACCESSIBILITY.md) • [client/src/components/CityMap.tsx](../client/src/components/CityMap.tsx) · `MapViewControl`

## Report limits and retries

99. **How do we test the last slot in the hourly quota?**  
   The test creates nine reports for Amra. Then it sends two new requests together and waits for both with `Promise.all`. One request saves the tenth report before the other counts. The test expects one 201, one 429 and exactly ten new reports.  
   [server/src/database/store.ts](../server/src/database/store.ts#L82-L104) · `addReport` • [server/test/reports.test.ts](../server/test/reports.test.ts#L241-L247)

100. **What does idempotency mean, and how does `requestId` prevent duplicates?**  
   An idempotent operation has the same effect when repeated. One form keeps one `requestId`. Before checking the quota, `addReport` looks for a row with the same `authorId` and `requestId`. On a match it returns the saved report. The upload helper discards any new photo.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `ReportForm` • [server/src/database/store.ts](../server/src/database/store.ts#L73-L80) · `addReport` • [server/src/uploads/uploads.ts](../server/src/uploads/uploads.ts#L56-L71) · `withPhoto`

101. **Why return 200 with `duplicate: true` instead of 409 on a retry?**  
   The server may have saved the report even if the first response never reached the resident. A 409 would suggest a conflict the resident needs to resolve. A 200 lets the form show the original tracking code, and `duplicate: true` tells it the report already existed. Only the first submission gets 201.  
   [server/src/routes/reports.ts](../server/src/routes/reports.ts#L48-L60) · `createReport`

## Sessions across tabs

102. **How does the client react to a 401?**  
   The API helper fires `cityfix:session-ended` and still throws the error. It skips the event for `/auth/login` and `/auth/me`, so a wrong password or a failed session check won’t trigger an expiry notice. `AuthProvider` clears the user and sets `sessionEnded`. On a protected page, `RequireAuth` redirects to sign-in and saves the return address in `next`. The form announces the message with `role="status"`.  
   [client/src/api.ts](../client/src/api.ts) · `request` • [client/src/auth/AuthProvider.tsx](../client/src/auth/AuthProvider.tsx) · `AuthProvider` • [client/src/auth/RequireAuth.tsx](../client/src/auth/RequireAuth.tsx) · `RequireAuth` • [client/src/components/AuthForm.tsx](../client/src/components/AuthForm.tsx) · `AuthForm`

103. **What should you expect after signing out or changing accounts in another tab?**  
   Automatic tab updates were removed to keep session handling simple. A tab checks the session on load. A protected request can return 401 and sign that tab out. If another tab switched to a valid account, reload before acting so the displayed name matches the cookie.  
   [client/src/auth/AuthProvider.tsx](../client/src/auth/AuthProvider.tsx) · `checkSession, onSessionEnded` • [client/src/api.ts](../client/src/api.ts) · `getMe, request`

## Mobile header and display settings

104. **Why did we compact the mobile header, and how can we measure the difference?**  
   At 390 px the old header took four rows. Below 640 px the controls now share one row and the navigation links use a second. Report opens the form. Sign out moves to the account or admin page. To check the result, count rows at 390 px in both languages, signed in and signed out.  
   [client/src/components/NavBar.tsx](../client/src/components/NavBar.tsx) · `NavBar` • [client/src/components/NavBar.module.css](../client/src/components/NavBar.module.css) • [client/src/components/SignOutButton.tsx](../client/src/components/SignOutButton.tsx) · `SignOutButton` • [client/src/components/SignOutButton.module.css](../client/src/components/SignOutButton.module.css)

105. **How does changing one font size make the whole interface larger?**  
   One `rem` equals the root font size. The Aa panel chooses 100%, 112.5% or 125%. With a 16 px default, a `1rem` title becomes 16, 18 or 20 px. Padding and gaps measured in `rem` grow too.  
   [client/src/components/DisplaySettings.tsx](../client/src/components/DisplaySettings.tsx) · `DisplaySettings` • [client/src/index.css](../client/src/index.css) · `text-scale-1, text-scale-2, text-scale-3`

106. **How does high contrast work, and why apply it before the first paint?**  
   `html.high-contrast` changes CSS variables for text, panels and borders. The focus outline grows from 2 px to 3 px. A script reads `cityfix-display` before React starts to avoid a flash of the wrong colors. If no contrast setting was saved, it checks the system preference.  
   [client/src/index.css](../client/src/index.css) · `html.high-contrast` • [client/index.html](../client/index.html) • [client/src/components/DisplaySettings.tsx](../client/src/components/DisplaySettings.tsx) · `DisplaySettings`

## Meaningful text and photo review

107. **What counts as meaningful report text?**  
   After the length check, a title needs at least one word and a description needs at least three. A word is a run of two or more Unicode letters, so č, ć, š, ž and đ count. At least half of the non-space characters must be letters. Six or more copies of the same character in a row fail the check. “Rupa na cesti kod škole” passes all three checks. “1231231231” meets the description length limit but contains no words.  
   [server/src/validation/validation.ts](../server/src/validation/validation.ts#L25-L35) · `meaningfulTextError` • [client/src/components/reportFields.ts](../client/src/components/reportFields.ts) · `invalidLength, meaningfulTextError, reportFieldError`

108. **Why check the text on the server if the form already checks it?**  
   The form gives immediate feedback and puts focus on the first invalid field. Anyone can skip the form and send a request directly to the API. The server checks the same rules before saving so every report has to pass them.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `next` • [server/src/validation/validation.ts](../server/src/validation/validation.ts#L25-L53) · `reportError, meaningfulTextError`

109. **Who can see a resident’s photo while it waits for review?**  
   The API sends the pending URL only to the author and staff. Other viewers receive `photo: null`. Anyone who already has the file URL can fetch it. Approval publishes the link. Removal deletes the file and notifies the author. Staff repair photos need no review.  
   [server/src/reports/publicReport.ts](../server/src/reports/publicReport.ts#L5-L31) · `publicReport` • [server/src/app.ts](../server/src/app.ts#L51-L58) · `createApp` • [server/src/routes/admin.ts](../server/src/routes/admin.ts#L81-L100) · `adminRoutes` • [server/src/database/store.ts](../server/src/database/store.ts#L132-L145) · `reviewReportPhoto` • [client/src/components/admin/PhotoReview.tsx](../client/src/components/admin/PhotoReview.tsx) · `PhotoReview`

110. **Why do staff review photos instead of using automatic image recognition?**  
   A valid JPEG could show a perfectly good road. No simple rule can reliably tell whether the image shows the pothole described in the report. Staff can compare the photo with the report before publishing it. An external AI service would cost money and send residents’ photos to a third party. Image recognition was also outside the course.  
   [client/src/components/admin/PhotoReview.tsx](../client/src/components/admin/PhotoReview.tsx) · `PhotoReview` • [client/src/components/ReportPhotos.tsx](../client/src/components/ReportPhotos.tsx) · `ReportPhotos`

## Sample data in both languages

111. **Why is the sample data in two languages but new reports are not?**  
   The sample data includes Bosnian text for the demo. The seed puts it in columns such as `titleBs` and `noteBs`. The API uses the requested language when a translation exists. New reports stay as written. CityFix sends no text to a translation service.  
   [server/scripts/seed.ts](../server/scripts/seed.ts#L76-L115) · `replaceDatabase` • [client/src/api.ts](../client/src/api.ts) · `request` • [server/src/app.ts](../server/src/app.ts#L35-L40) · `createApp` • [server/src/reports/publicReport.ts](../server/src/reports/publicReport.ts#L5-L20) · `publicReport` • [server/src/notifications/notifications.ts](../server/src/notifications/notifications.ts#L5-L12) · `publicNotification`

## Demo interface (phase 13)

112. **How does the tracking page know which progress step is current?**  
   The last history entry sets the current status. Dates come from the repair cycle starting at the latest Open entry. A skipped step can show a check without a date. If a fixed report is now open, the page shows when it reopened.  
   [client/src/components/ReportProgress.tsx](../client/src/components/ReportProgress.tsx) · `ReportProgress` • [client/src/components/ReportHistory.tsx](../client/src/components/ReportHistory.tsx) · `ReportHistory`

113. **How are the before and after photos shown?**  
   The resident adds the first photo when reporting. It is labelled Before. Staff can add a photo only when they mark the report fixed. It appears beside the first one as After, or below it on a phone. Each photo is a `figure` with a `figcaption`, so the label is part of the page text. If the resident sees the wrong after photo, they can press Still broken.  
   [client/src/components/ReportPhotos.tsx](../client/src/components/ReportPhotos.tsx) · `ReportPhotos, Photo`

114. **Why does the heatmap use a second map source?**  
   The pin source merges nearby points into a bubble. A heatmap needs every location to measure density. Its separate source gets the same filtered reports without clustering. The weight is `1 + supporters / 10`, capped at 5.  
   [client/src/map/clusters.ts](../client/src/map/clusters.ts) · `addReportLayers, syncReports, showHeatmap`

115. **How does the search find "ćevabdžinica" when someone types "cevabdzinica"?**  
   `searchText` lowercases the query and report fields. `normalize("NFD")` splits ć into c and a mark. The function removes marks and changes đ to dj. After a half-second pause the map moves to a matching place or fits the matching reports.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `searchText, findPlace` • [client/src/neighborhoods.ts](../client/src/neighborhoods.ts) · `neighborhoods` • [client/src/components/CityMap.tsx](../client/src/components/CityMap.tsx) · `HomeReports`

## Abuse protection (phase 14)

116. **How do you stop someone from making fake accounts to push a report up?**  
   Two limits. One network address can create three accounts per hour (429 after that). And an account younger than 24 hours cannot add “Me too” or say someone else’s repair is still broken (403, “New accounts can do this 24 hours after signing up”). A fake account would have to wait a day before it counts. The author can always reopen their own report.  
   [server/src/routes/auth.ts](../server/src/routes/auth.ts#L21-L38) · `newAccounts` • [server/src/auth/auth.ts](../server/src/auth/auth.ts#L31-L34) · `isNewAccount` • [server/src/routes/reports.ts](../server/src/routes/reports.ts#L107-L115) · `changeSupport` • [server/src/database/store.ts](../server/src/database/store.ts#L147-L164) · `markStillBroken`

117. **Why is the limiter in memory and not in the database?**  
   The login and registration counters only cover short windows on one server. A restart resets them. Several servers would need shared counters to enforce the same limits. Report quotas already use stored rows.  
   [server/src/auth/limiter.ts](../server/src/auth/limiter.ts#L1-L32) · `createLimiter` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L14-L29) · `authRoutes` • [server/src/database/store.ts](../server/src/database/store.ts#L82-L87) · `addReport`

118. **Can you tell which staff member closed a report?**  
   For new status changes the server stores `byId`, `byName` and `byRole` on the history row. Only staff receive `by` with the name and role. The tracking page can show “by Lejla Hadžić (staff)” to an admin. Older rows can lack these fields.  
   [server/src/database/store.ts](../server/src/database/store.ts#L106-L122) · `applyStatusChange` • [server/src/reports/publicReport.ts](../server/src/reports/publicReport.ts#L16-L20) · `publicReport` • [client/src/components/ReportHistory.tsx](../client/src/components/ReportHistory.tsx) · `ReportHistory`

119. **The staff password is in the public README. Isn't that a hole?**  
   The listed passwords are public demo credentials. Set `CITYFIX_ADMIN_PASSWORD` in `server/.env` before seeding to override the staff password. The seed hashes the chosen value. This setting leaves the resident demo passwords unchanged.  
   [server/scripts/seed.ts](../server/scripts/seed.ts#L33-L48) · `seedDatabase`

## Report steps, loading, toasts, light theme and React tests (phase 15)

120. **How does the step-by-step report form remember what you typed when you go back?**  
   One `ReportForm` holds the values in state while the visible step changes. Next checks the current step and focuses the first problem. Pressing Enter in the title advances to review if the text is valid. Only step four sends the report.  
   [client/src/pages/ReportPage.tsx](../client/src/pages/ReportPage.tsx) · `next, handleSubmit` • [client/src/components/ReportSteps.tsx](../client/src/components/ReportSteps.tsx) · `ReportSteps` • [client/src/components/ReportReview.tsx](../client/src/components/ReportReview.tsx) · `ReportReview`

121. **Why do skeletons still contain the text "Loading reports…"?**  
   The grey blocks are only for sighted users (`aria-hidden`). Screen readers would hear nothing, so the old sentence stays as hidden text inside `role="status"`. The pulse stops when the reader asks for reduced motion.  
   [client/src/components/Skeleton.tsx](../client/src/components/Skeleton.tsx) · `ReportsSkeleton`

122. **How do toasts reach screen-reader users without stealing focus?**  
   The app keeps a polite live region on the page. `showToast` adds a message without moving focus. The region holds up to three messages. Each one has a close button and its own four-second timer.  
   [client/src/components/Toast.tsx](../client/src/components/Toast.tsx) · `ToastProvider, showToast` • [client/src/components/useToast.ts](../client/src/components/useToast.ts) · `useToast`

123. **How does the light theme work without rewriting every component?**  
   Shared CSS variables set the page, panel, text and accent colors. `html.light` changes their values. The startup script applies the saved class before the first paint. The map follows too: `usePageTheme` in `BaseMap` watches the `<html>` class with a `MutationObserver` and builds a new map with the light Positron style or the dark style.  
   [client/src/index.css](../client/src/index.css) · `html.light` • [client/index.html](../client/index.html) • [client/src/components/DisplaySettings.tsx](../client/src/components/DisplaySettings.tsx) · `DisplaySettings` • [client/src/map/BaseMap.tsx](../client/src/map/BaseMap.tsx) · `usePageTheme`

124. **How do you test React components?**  
   Vitest runs the tests in jsdom. Testing Library finds controls by role and label. The report form test replaces the API and location picker with stand-ins. It checks that retrying sends the same request ID. The root `npm test` runs the 116 server tests first, then the 48 client tests.  
   [client/src/pages/ReportPage.test.tsx](../client/src/pages/ReportPage.test.tsx) • [client/src/test/setup.ts](../client/src/test/setup.ts) • [client/vite.config.ts](../client/vite.config.ts) • [package.json](../package.json) · `scripts.test` • [.github/workflows/ci.yml](../.github/workflows/ci.yml)

## Course stack

125. **How does CityFix create the same six tables for the app and tests?**  
   `database.ts` opens the chosen SQLite file with `new Database(...)`. One `db.exec` runs six `CREATE TABLE IF NOT EXISTS` statements. They create any missing tables and leave existing rows alone. The `.db` files stay local. The app needs no database server or `.env` file.  
   [server/src/database/database.ts](../server/src/database/database.ts#L1-L10) · `db` • [server/src/database/database.ts](../server/src/database/database.ts#L11-L40) · `users, reports` • [server/src/database/database.ts](../server/src/database/database.ts#L42-L78) · `statusChanges, supports, stillBrokenVotes, notifications` • [.gitignore](../.gitignore#L11-L12)

126. **How do SQLite columns match our TypeScript types?**  
   Column names match the fields of `User`, `Report`, `StatusChange` and `Notification`. A `SELECT *` row already has the right names. For example, `reports.id` is a `TEXT PRIMARY KEY` and `Report.id` is a string. SQLite assigns each `statusChanges` row an integer ID with `AUTOINCREMENT`.  
   [server/src/database/database.ts](../server/src/database/database.ts#L21-L52) · `reports, statusChanges` • [server/src/types.ts](../server/src/types.ts#L4-L63) · `User, Report, StatusChange, Notification` • [server/src/database/store.ts](../server/src/database/store.ts#L17-L24) · `findReport, reportDetails`

127. **When do we use `.run()`, `.get()` and `.all()`?**  
   `db.prepare(sql)` prepares a statement. Use `.run()` to insert, update or delete rows. `findReport` uses `.get(code)` for one row or `undefined` if there is no match. `reportDetails` uses `.all(report.id)` for an array of history entries.  
   [server/src/database/store.ts](../server/src/database/store.ts#L17-L35) · `findReport, reportDetails` • [server/src/database/store.ts](../server/src/database/store.ts#L37-L57) · `insertUser, insertReport, insertStatusChange`

128. **Why use a `?` placeholder when checking for a duplicate email?**  
   `addUser` prepares `SELECT id FROM users WHERE email = ?`. It passes the email separately with `.get(user.email)`. SQLite treats the email as a value, which prevents SQL injection. If a row exists, `addUser` returns `false` and the route sends 409 with “Email is already registered”.  
   [server/src/validation/validation.ts](../server/src/validation/validation.ts#L65-L67) · `normalizeEmail` • [server/src/database/store.ts](../server/src/database/store.ts#L59-L64) · `addUser` • [server/src/routes/auth.ts](../server/src/routes/auth.ts#L31-L54) · `authRoutes`

129. **What could stay saved if the server stopped halfway through a repair update?**  
   `applyStatusChange` updates the report, deletes Still broken votes, adds a history entry and calls `notifyStatusChange`. Each SQL statement saves its own change. A report could already say Fixed while its history still says In progress and nobody has received a notification.  
   [server/src/database/store.ts](../server/src/database/store.ts#L106-L122) · `applyStatusChange` • [server/src/notifications/notifications.ts](../server/src/notifications/notifications.ts#L21-L52) · `notifyStatusChange`

130. **How does CityFix count each resident only once per report?**  
   Both `supports` and `stillBrokenVotes` store `userId` and `reportId`. `setSupport` deletes the old pair before adding support. `markStillBroken` reads the votes for that report and skips a resident who already voted. Emir can still vote on other reports.  
   [server/src/database/database.ts](../server/src/database/database.ts#L54-L64) · `supports, stillBrokenVotes` • [server/src/database/store.ts](../server/src/database/store.ts#L182-L191) · `setSupport` • [server/src/database/store.ts](../server/src/database/store.ts#L147-L164) · `markStillBroken`

131. **Why do tests use `cityfix-test.db`?**  
   Tests clear and refill tables. `database.ts` chooses `server/data/cityfix-test.db` when `NODE_ENV=test` or the Node test runner is active. This keeps `server/data/cityfix.db` safe. The test files share one SQLite file, so `npm test` runs the server files one at a time.  
   [server/src/database/database.ts](../server/src/database/database.ts#L4-L7) · `testing` • [server/test/helpers.ts](../server/test/helpers.ts#L48-L65) · `resetDatabase` • [server/package.json](../server/package.json#L9-L17) · `scripts.test`

132. **How do `type` and `interface` differ, and why avoid `any`?**  
   Both can describe an object. A type alias can also name a union such as `"resident" | "admin"`. An interface can be extended and reopened to add fields. We use aliases for consistency. `any` skips useful checks. With `unknown` we must check a value before using it, as `trimmed` does.  
   [client/src/types.ts](../client/src/types.ts) · `Role, PublicUser` • [server/src/types.ts](../server/src/types.ts#L69-L72) · `ApiRequest` • [server/src/validation/validation.ts](../server/src/validation/validation.ts#L55-L58) · `trimmed`

133. **Why does the client build run two commands?**  
   `tsc -b` follows the app and Vite configuration references and checks their types. Both projects use `noEmit`. If the checks pass, `vite build` bundles JavaScript, CSS and other browser files into `client/dist/`.  
   [client/package.json](../client/package.json) · `scripts.build` • [client/tsconfig.json](../client/tsconfig.json) • [client/tsconfig.app.json](../client/tsconfig.app.json) • [client/tsconfig.node.json](../client/tsconfig.node.json)

134. **What does oxlint check, and why are there six warnings?**  
   Oxlint checks TypeScript and React patterns, including Hook use. Three warnings come from fetching in `useEffect` in `useFetch`. It clears an error immediately and passes in a dependency list the linter cannot verify. Three more flag state updates during map startup failure, photo preview cleanup and the bell’s first refresh. These updates can cause extra renders. The current run has six warnings and zero errors.  
   [client/.oxlintrc.json](../client/.oxlintrc.json) • [client/src/useFetch.ts](../client/src/useFetch.ts) · `useFetch` • [client/src/map/BaseMap.tsx](../client/src/map/BaseMap.tsx) · `LocalizedMap` • [client/src/components/PhotoInput.tsx](../client/src/components/PhotoInput.tsx) · `PhotoInput` • [client/src/components/NotificationBell.tsx](../client/src/components/NotificationBell.tsx) · `refresh`

135. **How does `styles.card` work, and why use `:global(html.light)`?**  
   Vite turns the module’s `.card` into a unique class name. The imported `styles` object maps `card` to that name. React puts it on the list item. In `:global(html.light) .card` the root selector stays unchanged, so the local card follows the page theme.  
   [client/src/components/ReportCard.tsx](../client/src/components/ReportCard.tsx) · `ReportCard` • [client/src/components/ReportCard.module.css](../client/src/components/ReportCard.module.css) • [client/src/index.css](../client/src/index.css)

136. **How does `data-tone` give a status its color?**  
   The status data gives Fixed the tone `lime`. The chip renders `data-tone="lime"`. Global CSS sets `--tone` to `var(--lime)` and uses it for text, border and background. The word “Fixed” is still visible, so color is only one clue.  
   [client/src/statuses.ts](../client/src/statuses.ts) · `statuses` • [client/src/components/StatusChip.tsx](../client/src/components/StatusChip.tsx) · `StatusChip` • [client/src/index.css](../client/src/index.css)

137. **Why did we remove `useMemo`, `useCallback`, lazy map loading and tab sync?**  
   We simplified the React code so the team can explain it using the course examples. Home filters during render and uses ordinary functions. Pages import maps directly. `BaseMap` uses `try/catch` and map error events for the fallback. Each tab checks its session on load and clears it on a protected 401. `showToast` starts its timer when it adds a message. `usePanel` remembers the path where it opened and compares it with the current page.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `HomePage` • [client/src/map/BaseMap.tsx](../client/src/map/BaseMap.tsx) · `LocalizedMap` • [client/src/auth/AuthProvider.tsx](../client/src/auth/AuthProvider.tsx) · `AuthProvider` • [client/src/components/Toast.tsx](../client/src/components/Toast.tsx) · `showToast` • [client/src/components/usePanel.ts](../client/src/components/usePanel.ts) · `usePanel`

138. **Why wrap the City status table in a visually hidden `div`?**  
   A table can grow wider than one pixel to fit its cells. At 320 px with 125% text that widened the whole page. A `div` can stay one pixel wide and clip the table inside it. Screen readers still get the caption, headers and counts.  
   [client/src/pages/StatusPage.tsx](../client/src/pages/StatusPage.tsx) · `CategoryChart` • [client/src/index.css](../client/src/index.css) · `.visually-hidden`

## Offensive words (phase 21)

139. **How does CityFix refuse swear words, and why does it compare whole words?**  
   `hasOffensiveWords` makes the text lowercase, removes Bosnian accents and reads look-alike characters such as `1` and `$` as letters. Then it checks every word against two lists. `words` must match the whole word, such as `ass` or `kurac`. `stems` match the start of a word, so `jeb` also catches jebem and jebote. Searching inside words would block ordinary words like `class`, `hljeb` (bread) and `žlijeb` (gutter). The server checks reports and names. The client has an identical copy, so the form shows the error before sending, and a test fails if the two files differ.  
   [server/src/validation/profanity.ts](../server/src/validation/profanity.ts) · `hasOffensiveWords, plainWords, pattern` • [server/src/validation/validation.ts](../server/src/validation/validation.ts) · `reportError, registrationError` • [client/src/components/reportFields.ts](../client/src/components/reportFields.ts) · `reportFieldError` • [server/test/profanity.test.ts](../server/test/profanity.test.ts)

## Staff delete, map details and All (phase 22)

140. **What happens when staff delete a report?**  
   The row asks “Delete this report? This cannot be undone.” first. `DELETE /api/admin/reports/:code` is staff-only. `deleteReport` runs one SQL `DELETE` per table: supports, still-broken votes, status history, notifications with that code, then the report. Deleting the rows first leaves nothing pointing at a missing report. The route then removes the photo files and answers 204 with no body. The author is not told.  
   [server/src/database/store.ts](../server/src/database/store.ts) · `deleteReport` • [server/src/routes/admin.ts](../server/src/routes/admin.ts) · `adminRoutes` • [client/src/components/admin/AdminReportRow.tsx](../client/src/components/admin/AdminReportRow.tsx) · `confirmDelete` • [server/test/admin.test.ts](../server/test/admin.test.ts)

141. **Why is the pin's detail a card over the map and not a MapLibre popup?**  
   MapLibre fills a popup with plain DOM nodes, outside React. Me too needs React state, the signed-in user and toasts. Putting React inside the popup would need `createPortal`, and the popup closed whenever the list changed after Me too. The card is an ordinary component that `CityMap` renders above the map. It finds the open report in the current list, so new support counts show at once and a filter that hides the report also closes the card.  
   [client/src/components/ReportPreview.tsx](../client/src/components/ReportPreview.tsx) · `ReportPreview` • [client/src/components/CityMap.tsx](../client/src/components/CityMap.tsx) · `HomeReports` • [client/src/map/pins.ts](../client/src/map/pins.ts) · `addReportPin`

142. **Why does All also clear the category?**  
   Residents read All as “show everything”. Earlier it only cleared the status, so with Roads chosen it still showed only roads. Now it clears both. Its count is every report that matches the search, and it is pressed only when no category and no status is chosen.  
   [client/src/pages/HomePage.tsx](../client/src/pages/HomePage.tsx) · `HomePage`

