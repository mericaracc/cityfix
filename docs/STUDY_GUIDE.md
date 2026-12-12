# CityFix oral exam study guide

Practice in pairs. Cover the answer, explain the idea in your own words, then open the linked file and find the named function. For a walkthrough, follow one value such as the tracking code across the browser, API and store.

## Architecture

1. **What does the browser do, and what does the server decide?**  
   React collects a pin, category and description. Express checks permissions and input, assigns the neighborhood and creates the first history entry.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `ReportForm` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport`

2. **How does selecting a card reach the database?**  
   The title links to `/track/:code`. The detail component requests that code through the API. The server reads the reports and returns the public version of the match.  
   [client/src/components/ReportCard.jsx](../client/src/components/ReportCard.jsx) · `ReportCard` • [client/src/pages/TrackPage.jsx](../client/src/pages/TrackPage.jsx) · `ReportDetail` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes`

3. **Why is there a shared API file?**  
   It keeps the `/api` prefix, cookie handling, JSON encoding and error handling in one place. A page can call a short function such as `getReports()`.  
   [client/src/api.js](../client/src/api.js) · `request, getReports`

4. **Which parts survive a restart?**  
   Saved users and reports live in a JSON file. Photo files live on disk. Session IDs and expiry times live in a process-local Map and disappear on restart.  
   [server/src/store.js](../server/src/store.js) · `save` • [server/src/uploads.js](../server/src/uploads.js) · `saveCleanPhoto` • [server/src/auth.js](../server/src/auth.js) · `createSessions`

## Server and Express

5. **Where does the server start?**  
   The entry module loads dotenv, reads `PORT` with a fallback of 4000 and calls `createApp().listen(...)`. The factory builds the app separately.  
   [server/src/index.js](../server/src/index.js) · `createApp().listen` • [server/src/app.js](../server/src/app.js) · `createApp`

6. **What does Express middleware do here?**  
   Each step can prepare a request, end it or call `next()`. JSON and cookie parsers run before the routers, so handlers can use `req.body` and `req.cookies`.  
   [server/src/app.js](../server/src/app.js) · `createApp`

7. **How does Express build the full URL for the nearby search?**  
   The app mounts the reports router at `/api/reports`. That router registers GET `/nearby`. Together they handle GET `/api/reports/nearby`.  
   [server/src/app.js](../server/src/app.js) · `createApp` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes`

8. **Why do the named report routes come before `/:code`?**  
   Express tries matching routes in order. Registering `/mine` and `/nearby` first prevents the code handler from treating those words as tracking codes.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes`

9. **What happens if somebody sends broken JSON or requests an unknown API route?**  
   A parse failure returns 400 with “Invalid JSON”. The API fallback sends 404 with “Not found”. Both use an `error` field. Unexpected server failures get a generic 500 response.  
   [server/src/app.js](../server/src/app.js) · `handleError, notFound`

10. **Why can a built site open a tracking link on a fresh page load?**  
   Outside test mode, if the built index exists, Express serves static files and sends that index for remaining GET paths. React Router then selects the page. API and upload fallbacks run first.  
   [server/src/app.js](../server/src/app.js) · `createApp` • [client/src/App.jsx](../client/src/App.jsx) · `App`

## Data and store

11. **What does seeding actually change?**  
   It reads the demo data, hashes the three passwords, removes plaintext passwords from the runtime copy and replaces the database with three users and 16 reports.  
   [server/scripts/seed.js](../server/scripts/seed.js) · `seedDatabase` • [server/src/store.js](../server/src/store.js) · `replaceDatabase`

12. **Why does the newest demo report always look recent?**  
   The seed calculates one offset that places the newest report an hour before seeding. It shifts creation, history and repair dates together, preserving repair durations.  
   [server/scripts/seed.js](../server/scripts/seed.js) · `seedDatabase, shift`

13. **Why serialize writes if JavaScript runs one callback at a time?**  
   Two requests can both read the same old file while waiting for I/O. The later save could erase the first change. The promise queue runs each complete read, change and save in order within one process.  
   [server/src/store.js](../server/src/store.js) · `enqueue, withReport, setSupport`

14. **Can a failed write block every later request?**  
   The caller receives the failed promise. The queue keeps a separate promise with a catch handler so the next task can still run.  
   [server/src/store.js](../server/src/store.js) · `enqueue`

15. **Why write a temporary file first?**  
   The store writes the complete JSON to a sibling `.tmp` file and then renames it over the database. Readers see a complete version during replacement.  
   [server/src/store.js](../server/src/store.js) · `save`

16. **How do two simultaneous registrations avoid creating the same email twice?**  
   Each queued task reads the latest users and checks the normalized email before adding a user. A duplicate returns false, which the route turns into HTTP 409.  
   [server/src/store.js](../server/src/store.js) · `addUser` • [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes`

17. **How is a tracking code different from a report ID?**  
   The server creates a UUID for internal identification and a shorter `CF-` code for people. The store picks six uppercase letters or digits and retries collisions inside the queue.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport` • [server/src/store.js](../server/src/store.js) · `trackingCode, addReport`

## Auth and security

18. **Walk through what happens when Amra signs in.**  
   The form validates the fields and sends email, password and portal to POST `/api/auth/login`. The server checks the failure counter, password and role, sets a cookie and returns a public user. React saves that user in context and navigates.  
   [client/src/components/AuthForm.jsx](../client/src/components/AuthForm.jsx) · `AuthForm, handleSubmit` • [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes` • [server/src/auth.js](../server/src/auth.js) · `signIn`

19. **Why use scrypt and a salt?**  
   Scrypt makes each password guess cost time and memory. A fresh 16-byte random salt makes equal passwords produce different stored hashes. Verification uses the saved salt to derive the key again.  
   [server/src/auth.js](../server/src/auth.js) · `hashPassword, verifyPassword`

20. **Why use one generic login error?**  
   “Email or password is incorrect” gives the same 401 response for unknown emails and wrong passwords. The server also runs scrypt with a fallback salt for unknown users to reduce timing clues.  
   [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes` • [server/src/auth.js](../server/src/auth.js) · `verifyPassword`

21. **How does the server compare passwords?**  
   It derives a 64-byte key and compares it with the stored hash using `timingSafeEqual`. The comparison avoids stopping early on the first different byte.  
   [server/src/auth.js](../server/src/auth.js) · `verifyPassword`

22. **Why keep the session ID in an HttpOnly cookie?**  
   The browser sends it with requests while page JavaScript cannot read it directly. The cookie also uses `SameSite=Lax` and gains `Secure` when `NODE_ENV` is `production`.  
   [server/src/auth.js](../server/src/auth.js) · `createSessions, signIn` • [client/src/api.js](../client/src/api.js) · `request`

23. **What happens to an old session after a new sign-in or a logout?**  
   Sign-in removes the session identified by the incoming cookie and issues a new random 32-byte ID. Logout deletes that session and clears the cookie. A session also expires after eight hours.  
   [server/src/auth.js](../server/src/auth.js) · `signIn, signOut, loadUser`

24. **Can a resident become staff by changing the portal field?**  
   The server checks the stored role after verifying the password. A mismatch returns 403 with “This account cannot sign in here”. Registration always assigns `resident`.  
   [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes`

25. **What does the login lockout count?**  
   Failures are counted per pair of network address and trimmed, lowercased email. Five failures for one pair block it with 429 for the rest of a 15-minute window, across both portals. Wrong-portal attempts count; a successful login clears that pair. If we counted by email alone, an attacker could lock Amra out just by typing wrong passwords for her address. A second counter blocks an address after 20 failures for any emails, so one network cannot guess through many accounts.  
   [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes, recordFailure, isLocked` • [server/src/limiter.js](../server/src/limiter.js) · `createLimiter`

26. **When do protected routes return 401 or 403?**  
   A missing signed-in user gets 401, “Please sign in”. A signed-in user with the wrong role gets 403. Checking for a user first lets the role checks safely read `req.user.role`.  
   [server/src/auth.js](../server/src/auth.js) · `requireUser, requireResident, requireAdmin`

27. **Which registration rules run on the server?**  
   A trimmed name needs 2–60 characters. The email must match the format check and fit in 254 characters. A password needs 8–72 characters, a letter and a digit.  
   [server/src/validation.js](../server/src/validation.js) · `registrationError` • [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes`

28. **Which identity fields leave the server?**  
   The account response includes ID, name, email and role. Reports expose a supporter count and, for signed-in viewers, `isMine` and `supportedByMe`. The author ID and supporter list stay private.  
   [server/src/auth.js](../server/src/auth.js) · `publicUser` • [server/src/publicReport.js](../server/src/publicReport.js) · `publicReport`

## Reports, tracking and Me too

29. **Walk through what happens when Amra submits a report with a photo.**  
   The form checks fields and builds the report. The API helper puts the fields and `photo` in FormData. After resident checks, Multer receives the file and the server checks its signature. The route validates the report, saves it through the queue and returns 201 with the new code.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `submit` • [client/src/api.js](../client/src/api.js) · `createReport, withPhoto` • [server/src/uploads.js](../server/src/uploads.js) · `withPhoto` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport`

30. **What stops someone from submitting a pin outside Sarajevo?**  
   The server requires finite numeric coordinates within latitude 43.82–43.88 and longitude 18.30–18.45. It converts multipart strings to numbers. JSON must already contain numbers.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport` • [server/src/validation.js](../server/src/validation.js) · `reportLocationError`

31. **Which report text and categories are valid?**  
   After trimming, titles need 5–80 characters and descriptions need 10–1000. The allowed categories are `roads`, `garbage`, `streetlights` and `accessibility`.  
   [server/src/validation.js](../server/src/validation.js) · `reportError, reportLocationError`

32. **Could a client create an already fixed report?**  
   The server constructs the record itself. It takes the author from the session, starts with no supporters and sets `open` with the first note “Report received”.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport`

33. **How does the server choose a neighborhood?**  
   It estimates north and east distances in metres, scales longitude by the cosine of the mean latitude and picks the closest of ten centers. This is an approximation of neighborhood boundaries.  
   [server/src/neighborhoods.js](../server/src/neighborhoods.js) · `distanceMeters, nearestNeighborhood`

34. **What triggers “Already reported nearby?”?**  
   Once the form has a pin and a category, it requests nearby reports. The server returns matches in that category within 150 m, including the boundary, with status open or in progress.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `ReportForm` • [client/src/components/NearbyReports.jsx](../client/src/components/NearbyReports.jsx) · `NearbyReports` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes`

35. **How does the hourly limit handle simultaneous reports?**  
   The route counts the resident’s creations over the last hour and reserves a slot before awaiting the write. Ten occupied slots cause a 429 response. A failed write releases its slot. Restarting clears the Map.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport`

36. **What happens when someone types a lowercase tracking code?**  
   The form accepts either case and navigates with an uppercase code. The API also uppercases the lookup. An unknown code returns 404 with “No report with this tracking code”.  
   [client/src/pages/TrackPage.jsx](../client/src/pages/TrackPage.jsx) · `TrackingForm, track` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes`

37. **Walk through what happens when Emir presses Me too.**  
   The button immediately updates its count and pressed state. The API sends POST to add support or DELETE to remove it. The server checks the resident and updates the stored IDs. On failure the button restores the old state and shows the error.  
   [client/src/components/MeTooButton.jsx](../client/src/components/MeTooButton.jsx) · `toggle` • [client/src/api.js](../client/src/api.js) · `setSupport` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `changeSupport` • [server/src/store.js](../server/src/store.js) · `setSupport`

38. **Why can a repeated support request be safe while a repeated report submission creates a duplicate?**  
   Support is idempotent, meaning the same request repeated has the same effect as doing it once. The store checks membership before changing it. Each creation instead generates a fresh code. Check My reports after a lost response.  
   [server/src/store.js](../server/src/store.js) · `setSupport, addReport`

39. **Why can’t Amra support her own report?**  
   The button reads `isMine` and disables “Your report”. The store independently rejects adding the author’s ID. The route returns 403 with “You cannot support your own report”.  
   [client/src/components/MeTooButton.jsx](../client/src/components/MeTooButton.jsx) · `MeTooButton` • [server/src/store.js](../server/src/store.js) · `setSupport` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `changeSupport`

40. **Why is My reports empty for a newly seeded resident?**  
   The seeded reports have a null author. The mine endpoint selects only records whose author matches the current user and sorts them newest first. Supporting another report does not make it yours.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes, newestFirst` • [client/src/pages/AccountPage.jsx](../client/src/pages/AccountPage.jsx) · `AccountPage`

## Admin

41. **How does the staff queue decide what comes first?**  
   The server groups Open, In progress and Fixed in that order. Within a group it sorts by highest support, then earliest creation date.  
   [server/src/routes/admin.js](../server/src/routes/admin.js) · `queueOrder`

42. **Where are queue filters applied?**  
   The API accepts both status and category and rejects invalid values. The page requests all statuses in the selected category, then filters by status locally so it can count each tab.  
   [server/src/routes/admin.js](../server/src/routes/admin.js) · `adminRoutes` • [client/src/components/admin/ReportQueue.jsx](../client/src/components/admin/ReportQueue.jsx) · `ReportQueue, reportsFor`

43. **Walk through what happens when an admin marks a report Fixed.**  
   The panel sends a public note and optional after photo. The API makes a PATCH request. After staff and input checks, the store appends history, sets `fixedAt` and saves the photo path if supplied. The queue replaces the row and triggers a summary refresh.  
   [client/src/components/admin/StatusUpdatePanel.jsx](../client/src/components/admin/StatusUpdatePanel.jsx) · `submit` • [client/src/components/admin/ReportQueue.jsx](../client/src/components/admin/ReportQueue.jsx) · `save` • [server/src/routes/admin.js](../server/src/routes/admin.js) · `changeStatus` • [server/src/store.js](../server/src/store.js) · `updateReportStatus`

44. **Must every report pass through In progress?**  
   Staff may choose any different status. The panel suggests the next one. The store rejects an unchanged status inside the queue, so two identical simultaneous updates add only one history entry.  
   [client/src/components/admin/StatusUpdatePanel.jsx](../client/src/components/admin/StatusUpdatePanel.jsx) · `StatusUpdatePanel` • [server/src/store.js](../server/src/store.js) · `updateReportStatus`

45. **What does the citizen see from a staff update?**  
   A public note needs 3–200 characters after trimming. History records the status, timestamp and note. The tracking page displays them in order without adding a staff name.  
   [server/src/routes/admin.js](../server/src/routes/admin.js) · `changeStatus` • [server/src/store.js](../server/src/store.js) · `updateReportStatus` • [client/src/components/ReportHistory.jsx](../client/src/components/ReportHistory.jsx) · `ReportHistory`

46. **What happens if the repair fails and staff reopen the report?**  
   The store removes `fixedAt` and keeps the history and after photo. The public API still includes the photo path. The tracking page hides the after photo until the report is fixed again.  
   [server/src/store.js](../server/src/store.js) · `updateReportStatus` • [server/src/publicReport.js](../server/src/publicReport.js) · `publicReport` • [client/src/components/ReportPhotos.jsx](../client/src/components/ReportPhotos.jsx) · `ReportPhotos`

47. **Why does saving return the queue to All?**  
   The updated row might disappear under the previous status filter. Returning to All keeps the row available so its Update button can regain focus and a polite message can announce the change.  
   [client/src/components/admin/ReportQueue.jsx](../client/src/components/admin/ReportQueue.jsx) · `save` • [client/src/components/admin/AdminReportRow.jsx](../client/src/components/admin/AdminReportRow.jsx) · `AdminReportRow`

## Photos

48. **Why are there two functions named `withPhoto`?**  
   The client helper builds FormData only when a file exists. The server helper runs Multer, validates the file and calls the route’s save function. A request without a file can use JSON.  
   [client/src/api.js](../client/src/api.js) · `withPhoto` • [server/src/uploads.js](../server/src/uploads.js) · `withPhoto`

49. **What is checked before the upload starts?**  
   The browser checks for a nonempty JPEG, PNG or WebP file of at most 3 × 1024 × 1024 bytes. It shows a local preview and releases the temporary URL when the file changes or the form closes.  
   [client/src/components/PhotoInput.jsx](../client/src/components/PhotoInput.jsx) · `photoError, PhotoInput`

50. **Why check magic bytes?**  
   A filename or browser MIME type can be wrong. The server reads up to 12 header bytes and recognizes JPEG, PNG or WebP signatures. A matching header alone cannot prove that the whole image is valid.  
   [server/src/uploads.js](../server/src/uploads.js) · `imageExtension`

51. **How does an uploaded file get its public name?**  
   Multer allows one file up to 3 MB and starts it under a hidden dot-prefixed UUID. After the signature check the server renames it with the detected extension and returns a path under `/uploads/`.  
   [server/src/uploads.js](../server/src/uploads.js) · `withPhoto, saveCleanPhoto`

52. **What if an admin attaches an after photo to an In progress update?**  
   The route returns 400 with “An after photo can only be added when marking fixed”. The upload helper removes the file in its `finally` block when no report was saved.  
   [server/src/routes/admin.js](../server/src/routes/admin.js) · `changeStatus` • [server/src/uploads.js](../server/src/uploads.js) · `save`

53. **Why can the browser cache photos for a year?**  
   Each new file gets a unique URL. Express marks these files immutable for a year and sets `X-Content-Type-Options` to `nosniff`. Anyone with the URL can request the photo.  
   [server/src/uploads.js](../server/src/uploads.js) · `saveCleanPhoto` • [server/src/app.js](../server/src/app.js) · `createApp`

## City status

54. **How are the overview tiles and neighborhood rows calculated?**  
   The route counts reports by status. It starts with the complete lists of neighborhoods and categories and counts matching reports for each, so an empty neighborhood still has a row.  
   [server/src/routes/status.js](../server/src/routes/status.js) · `statusRoutes` • [server/src/reportStats.js](../server/src/reportStats.js) · `statusCounts`

55. **How do we calculate average repair time?**  
   For currently fixed reports with a repair date, subtract creation time from repair time, convert milliseconds to days and average the results. The function rounds to one decimal place.  
   [server/src/reportStats.js](../server/src/reportStats.js) · `avgDaysToFix`

56. **Is an average of zero the same as having no repairs?**  
   A very fast repair can round to zero. Without any timed repairs, City status receives `null` and displays “No fixes yet”. The reports endpoint substitutes 0, so its stats lose that distinction.  
   [server/src/reportStats.js](../server/src/reportStats.js) · `avgDaysToFix` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes` • [client/src/pages/StatusPage.jsx](../client/src/pages/StatusPage.jsx) · `Overview`

57. **Which reports count as fixed in the last 30 days?**  
   The report must still be fixed and its repair timestamp must fall between now minus 30 days and now, including both endpoints. Reopened reports drop out.  
   [server/src/routes/status.js](../server/src/routes/status.js) · `statusRoutes`

58. **Can an In progress report appear in Most supported open problems?**  
   Yes. The server ranks open and in-progress reports together by supporter count, takes up to five and converts each to its public shape.  
   [server/src/routes/status.js](../server/src/routes/status.js) · `statusRoutes`

## Client and React

59. **What mounts the React application?**  
   The entry module finds the root element and calls `createRoot(...).render(...)`. BrowserRouter wraps AuthProvider, which wraps App, so the pages share routing and session state.  
   [client/src/main.jsx](../client/src/main.jsx) · `createRoot` • [client/src/App.jsx](../client/src/App.jsx) · `App`

60. **Why do category filters change the pins and cards but leave the home statistics alone?**  
   Home fetches all reports once per session-state change. It derives one filtered list for both views and passes the original stats to the strip. Calling the API with a category would filter the stats too.  
   [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `HomePage, filterBy` • [server/src/routes/reports.js](../server/src/routes/reports.js) · `reportRoutes`

61. **How does support survive switching home filters?**  
   The button sends the saved count back to its parent. Home creates a new reports array and updates only the matching code, so a card that reappears gets the saved count.  
   [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `updateSupport` • [client/src/components/MeTooButton.jsx](../client/src/components/MeTooButton.jsx) · `toggle`

62. **How do we avoid showing a slow result for an old pin?**  
   The form keys the nearby component by coordinates and category. The effect cleanup marks the old request inactive, so its response cannot replace the new suggestions.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `ReportForm` • [client/src/components/NearbyReports.jsx](../client/src/components/NearbyReports.jsx) · `NearbyReports` • [client/src/useFetch.js](../client/src/useFetch.js) · `useFetch`

63. **How do the character counters agree with submission checks?**  
   The title and description share field definitions. The counter and validation both use trimmed text length. An invalid submit focuses the first missing or invalid field.  
   [client/src/components/ReportDetails.jsx](../client/src/components/ReportDetails.jsx) · `TextField, invalidLength` • [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `submit`

## Routing and auth context

64. **What restores sign-in after a reload?**  
   AuthProvider starts in a loading state and calls GET `/api/auth/me`. A valid session supplies the public user. An absent or expired session returns 200 with `user: null`.  
   [client/src/auth/AuthContext.jsx](../client/src/auth/AuthContext.jsx) · `AuthProvider` • [server/src/routes/auth.js](../server/src/routes/auth.js) · `authRoutes`

65. **Which pages use the role guard?**  
   App wraps `/account` for residents and `/admin` for admins. The guard waits for the session check and redirects the wrong role to the relevant sign-in page. The server checks permissions independently.  
   [client/src/App.jsx](../client/src/App.jsx) · `App` • [client/src/auth/RequireAuth.jsx](../client/src/auth/RequireAuth.jsx) · `RequireAuth`

66. **Why can a signed-out visitor open `/report`?**  
   The page shows an explanation and a sign-in link with `next=/report`. The login form allows an internal return path. Staff go to `/admin` and new registrations go to `/account`.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `ReportPage` • [client/src/components/AuthForm.jsx](../client/src/components/AuthForm.jsx) · `AuthForm, handleSubmit`

67. **Why might a tab show the previous user or still look signed in after a 401?**  
   Each tab keeps its own React state while tabs share the cookie. The session check runs on mount and the API helper throws errors without clearing context. Reload to check the current session again.  
   [client/src/auth/AuthContext.jsx](../client/src/auth/AuthContext.jsx) · `AuthProvider` • [client/src/api.js](../client/src/api.js) · `request`

## Map and MapLibre

68. **What is a vector map?**  
   A tile describes features such as road lines and building outlines. The browser draws them using style rules. CityFix can recolor major roads and use each building’s height to draw it in 3D.  
   [client/src/map/nightStyle.js](../client/src/map/nightStyle.js) · `applyNightStyle`

   **Why MapLibre and OpenFreeMap?**  
   MapLibre draws the map in the browser. OpenFreeMap provides a free dark style and vector tiles without an API key. We keep the credits for OpenFreeMap, OpenMapTiles and OpenStreetMap visible.  
   [client/src/map/BaseMap.jsx](../client/src/map/BaseMap.jsx) · `BaseMap`

69. **How do clusters and HTML markers stay in sync?**  
   The same filtered reports feed the cards and a GeoJSON source. MapLibre groups nearby points and draws a circle and count for each cluster. After each render we check the loaded points, reuse one HTML button per visible unclustered report ID and remove buttons that no longer belong on screen.  
   [client/src/map/clusters.js](../client/src/map/clusters.js) · `addReportLayers, syncReports, reportsToGeoJSON, syncMarkers`

   **What does Show on map do?**  
   Home selects the report and scrolls to the map. The camera moves to its coordinates at zoom 16, where clusters have split into pins. The popup opens when movement ends. Recenter restores the Sarajevo view at zoom 14.3.  
   [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `showOnMap` • [client/src/components/CityMap.jsx](../client/src/components/CityMap.jsx) · `HomeReports`

70. **Why do popups use `textContent`?**  
   A resident could type HTML in a report title. Assigning it to `textContent` displays the characters literally, so the browser cannot turn them into elements or run an event handler. We pass the finished nodes to MapLibre with `setDOMContent`.  
   [client/src/map/pins.js](../client/src/map/pins.js) · `openReport`

71. **What if GPS responds after a resident chooses a neighborhood?**  
   A manual choice increments a request counter. The GPS callback checks its original number and ignores an outdated response. The chosen pin stays in place.  
   [client/src/components/LocationPicker.jsx](../client/src/components/LocationPicker.jsx) · `locate, placePin`

72. **How does the map handle reduced motion?**  
   CSS stops the pulse rings when the device requests reduced motion. Before moving to a report, zooming into a cluster or recentering, we check the same preference and use `jumpTo` to change the view immediately.  
   [client/src/map/BaseMap.jsx](../client/src/map/BaseMap.jsx) · `moveMap` • [client/src/index.css](../client/src/index.css) · `prefers-reduced-motion`

   **What happens when the map column changes size?**  
   A wrapping header or a different column width can resize the map without a window resize. MapLibre observes its container and adjusts the canvas. React keeps the same map until the component unmounts, then calls `remove()`.  
   [client/src/map/BaseMap.jsx](../client/src/map/BaseMap.jsx) · `BaseMap`

   **Why is the map loaded as a separate file?**  
   MapLibre is about 1 MB. With `React.lazy` and `Suspense`, Vite puts the map code in its own file, which the browser downloads only when a page shows a map. The main file dropped from about 1.3 MB to about 208 kB, so the header, the reports list and pages like City status appear sooner. While the map file loads, `MapLoading` shows "Loading map…". The map's CSS is imported in `BaseMap.jsx`, so it goes into the same separate file.  
   [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `lazy` • [client/src/map/MapLoading.jsx](../client/src/map/MapLoading.jsx) · `MapLoading` • [client/vite.config.js](../client/vite.config.js) · `chunkSizeWarningLimit`

## Styling and Tailwind

73. **How do category buttons and map pins stay consistent?**  
   Both use the same color classes and SVG paths from the category definitions. Tailwind scans the source files for those classes and provides the custom palette.  
   [client/src/components/CategoryChip.jsx](../client/src/components/CategoryChip.jsx) · `CategoryIcon, CategoryChip` • [client/src/map/pins.js](../client/src/map/pins.js) · `createPin` • [client/tailwind.config.js](../client/tailwind.config.js) · `theme.extend`

74. **What changes between a desktop and a smaller screen?**  
   The home layout uses a two-column grid only when there is at least 64rem of width and 40rem of height. Otherwise the map and list stack, and the map uses 60vh with a minimum height.  
   [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `HomePage` • [client/src/index.css](../client/src/index.css) · `.dashboard, .map-region`

75. **How does City status draw bars without a chart library?**  
   Each segment is a div whose width is its count divided by the category total, times 100 percent. Empty categories use zero width. Labels below the bar stay readable even for tiny segments.  
   [client/src/pages/StatusPage.jsx](../client/src/pages/StatusPage.jsx) · `CategoryBar`

## Accessibility

76. **How can a keyboard user skip a long navigation bar or the map?**  
   Tab reveals “Skip to content”, which links to the main element. On the home page “Skip map to recent reports” targets the Recent reports heading. Both targets have `tabIndex={-1}` for focus.  
   [client/src/App.jsx](../client/src/App.jsx) · `App` • [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `HomePage`

77. **Can a resident submit a report without clicking the map?**  
   Yes. Choosing a neighborhood places the pin at its center and announces the coordinates. Category buttons, text fields and Submit report are keyboard controls. The photo is optional.  
   [client/src/components/LocationPicker.jsx](../client/src/components/LocationPicker.jsx) · `LocationPicker, placePin` • [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `ReportForm`

78. **How do screen readers get the category chart data?**  
   The visual bars are hidden from assistive technology. A visually hidden table provides the same counts with a caption and row and column headers.  
   [client/src/pages/StatusPage.jsx](../client/src/pages/StatusPage.jsx) · `CategoryChart`

79. **How do people notice errors or changes without relying on color?**  
   Fields connect labels and help text to inputs, mark invalid values and use alerts. Status chips print words. Me too exposes `aria-pressed` so the current choice is available to assistive technology.  
   [client/src/components/Field.jsx](../client/src/components/Field.jsx) · `Field` • [client/src/components/StatusChip.jsx](../client/src/components/StatusChip.jsx) · `StatusChip` • [client/src/components/MeTooButton.jsx](../client/src/components/MeTooButton.jsx) · `MeTooButton`

80. **How does CityFix respect reduced motion?**  
   CSS disables animations and transitions across the app. Try turning on reduced motion and selecting **Show on map**. The view should change immediately and the pins should stay still.  
   [client/src/map/BaseMap.jsx](../client/src/map/BaseMap.jsx) · `moveMap` • [client/src/index.css](../client/src/index.css) · `prefers-reduced-motion`

## Testing

81. **Why do tests use `createApp` instead of importing the listening server?**  
   Supertest can exercise a fresh Express app with temporary database and upload paths. It avoids relying on the running demo at port 4000 and gives each test new session and rate-limit state.  
   [server/src/app.js](../server/src/app.js) · `createApp` • [server/test/helpers.js](../server/test/helpers.js) · `beforeEach`

82. **How are test data isolated?**  
   The suite seeds a temporary database once. Before each test it restores that data, clears the temporary uploads and creates a fresh app. The final hook removes the temporary directory.  
   [server/test/helpers.js](../server/test/helpers.js) · `before, beforeEach, after`

83. **How can a test check an eight-hour expiry without waiting eight hours?**  
   Node’s mock timers control Date. The test signs in, advances the clock eight hours, replays the cookie and expects a null user.  
   [server/test/helpers.js](../server/test/helpers.js) · `login, cookie` • [server/test/auth.test.js](../server/test/auth.test.js) · `test`

84. **How do tests catch accidental leaks of private fields?**  
   A shared response check searches the response text for forbidden keys such as `passwordHash`, `authorId` and `supporterIds`. It also checks that an error body has one nonempty error string.  
   [server/test/helpers.js](../server/test/helpers.js) · `checkResponse`

85. **How would you demonstrate that two support requests cannot count twice?**  
   The support test sends two POST requests for the same user and code with `Promise.all`. Both must return the same single increase. Repeated DELETE requests must preserve another resident’s support.  
   [server/test/helpers.js](../server/test/helpers.js) · `supportReport` • [server/test/reports.test.js](../server/test/reports.test.js) · `test` • [server/src/store.js](../server/src/store.js) · `setSupport`

## Tooling, lint and build

86. **What runs when we type `npm run dev`?**  
   The root script uses concurrently to run the server and client dev scripts together. Node watches the server entry file. Vite serves port 5180 and proxies both `/api` and `/uploads` to port 4000.  
   [package.json](../package.json) · `scripts.dev` • [client/vite.config.js](../client/vite.config.js) · `defineConfig` • [server/src/index.js](../server/src/index.js) · `createApp().listen`

87. **Why are there separate ESLint configurations?**  
   The server uses Node globals. The client enables JSX, browser globals and React and Hooks rules, and ignores build output. The root lint script checks the server first and then the client.  
   [server/eslint.config.js](../server/eslint.config.js) · `js.configs.recommended` • [client/eslint.config.js](../client/eslint.config.js) · `hooks.configs.recommended` • [package.json](../package.json) · `scripts.lint`

88. **What is the difference between building and starting?**  
   The build script runs Vite to produce `client/dist`. Start runs the Express entry file. At startup the app checks for the built index before it adds the client routes.  
   [package.json](../package.json) · `scripts.build, scripts.start` • [server/src/app.js](../server/src/app.js) · `createApp`

## Notifications, Still broken and Bosnian

89. **When does a resident get a notification?**  
   When staff change the status of a report they wrote or supported, and when a report they care about is reopened. `notifyStatusChange` runs inside the same store write as the status change, so the change and its notifications are saved together. Placeholder supporters from the seed (`seed-N`) and the person who made the change get nothing.  
   [server/src/notifications.js](../server/src/notifications.js) · `notifyStatusChange` • [server/src/routes/notifications.js](../server/src/routes/notifications.js) · `notificationRoutes`

90. **How does the bell stay up to date without WebSockets?**  
   It asks `GET /api/notifications` after sign-in, on every route change and every 60 seconds while the tab is visible. That is simple polling: a little extra traffic, but no extra server technology to explain or run. Opening the panel calls `POST /api/notifications/read`.  
   [client/src/components/NotificationBell.jsx](../client/src/components/NotificationBell.jsx) · `NotificationBell`

91. **Why can the author reopen a report alone, but others need two votes?**  
   The author knows the problem best and is the person the fix was for. For everyone else one click could be a mistake or abuse, so two different residents must agree. Votes are user ids in `stillBrokenIds`, so pressing twice counts once. Any status change empties the list.  
   [server/src/store.js](../server/src/store.js) · `markStillBroken` • [client/src/components/StillBroken.jsx](../client/src/components/StillBroken.jsx) · `StillBroken`

92. **How does the Bosnian translation work?**  
   `bs.js` is one object: the key is the English sentence, the value is the Bosnian one. `t('Report a problem')` returns the Bosnian text when Bosnian is chosen and the key exists, otherwise the English text. No library is needed, and a missing translation can never break the page. Server error messages go through `t()` too, so they translate when the dictionary has the exact English text.  
   [client/src/i18n/LanguageProvider.jsx](../client/src/i18n/LanguageProvider.jsx) · `useT` • [client/src/i18n/bs.js](../client/src/i18n/bs.js)

93. **Why are numbers and dates formatted with `hr-BA` in Bosnian mode?**  
   Chrome ships incomplete Bosnian data for `Intl`: it printed "-6 h" and "6 days". Croatian uses the same words for these ("prije 6 h", "6 dana"), so we format with `hr-BA`. Month names differ between the two languages, so dates are shown as numbers.  
   [client/src/i18n/LanguageProvider.jsx](../client/src/i18n/LanguageProvider.jsx) · `locale`

94. **Why does translation help accessibility and social responsibility?**  
   Many Sarajevo residents, especially older people, do not read English. A city service that only speaks English excludes them. The language is also set on `<html lang>`, so screen readers pronounce the text correctly.

## Photo privacy

95. **Why does CityFix strip EXIF from photos?**  
   A phone can record the exact GPS position, time, phone model and owner's name inside a photo. Anyone who downloads a public report or repair photo could read those details. The server removes EXIF before saving the file. The report's map pin stays public.  
   [server/src/uploads.js](../server/src/uploads.js) · `withPhoto, saveCleanPhoto` • [server/src/stripMetadata.js](../server/src/stripMetadata.js) · `stripMetadata`

96. **How does the JPEG marker walk work?**  
   After the opening marker, we read each header's marker and two-byte length. The length includes its own two bytes, so we know where the header ends. We skip APP1 through APP15 and comments, keep APP0 and the image headers, and copy each compressed scan unchanged. A progressive JPEG can have several scans with headers between them.  
   [server/src/stripMetadata.js](../server/src/stripMetadata.js) · `stripJpeg, isFrameMarker, findScanEnd`

97. **Why can we do this without an image library?**  
   The formats store metadata in labeled sections with known lengths. Node's `Buffer` can read those lengths and copy the sections we keep without decoding or recompressing the pixels. For WebP we also update the file size and clear the EXIF and XMP flags.  
   [server/src/stripMetadata.js](../server/src/stripMetadata.js) · `stripMetadata, stripJpeg, stripPng, stripWebp`

98. **How did you check that CityFix is accessible?**  
   We measured instead of guessing. Lighthouse scored 100 on every public page. axe-core, the rule engine inside Lighthouse, found 0 WCAG 2.2 AA violations on 8 pages in both languages, including the notification panel, the form after an empty submit and the admin screens. A script focused all 204 focusable elements and confirmed each one shows a focus ring, and every page was checked at 320 px width. The audit found two real problems, which we fixed: the language buttons' spoken names did not match their visible text, and the category error was not linked to the category buttons. After the later UI changes we measured again: 22 more screens with 0 violations, and one new problem fixed — on a phone the Pins/Heatmap switch covered a map pin, so the pin was too small to tap (WCAG 2.5.8). The switch moved above the map. Automated tools find only part of the problems, so we also test with the keyboard and a screen reader.  
   [docs/ACCESSIBILITY.md](ACCESSIBILITY.md) • [client/src/components/NavBar.jsx](../client/src/components/NavBar.jsx) · `LanguageSwitch`

## Report limits and retries

99. **Why count stored reports inside the queued write?**  
   Phase 7 replaces the in-memory counter described in question 35. Stored reports survive a restart, so the server can still count each resident’s reports from the last hour. If two requests arrive when the resident has nine reports, the queue lets the first save the tenth before the second counts. The second gets 429.  
   [server/src/store.js](../server/src/store.js) · `enqueue, addReport`

100. **What does idempotency mean, and how does `requestId` prevent duplicates?**  
   An idempotent operation has the same effect whether we send it once or repeat it. The form reuses one `requestId` for every retry. Inside the queue, the server looks for a report with that ID and the same author. A match returns the saved report, uses no extra quota and discards any new upload.  
   [server/src/store.js](../server/src/store.js) · `addReport` • [server/src/uploads.js](../server/src/uploads.js) · `withPhoto`

101. **Why return 200 with `duplicate: true` instead of 409 on a retry?**  
   The server may have saved the report even if the first response never reached the resident. A 409 would suggest a conflict the resident needs to resolve. A 200 lets the form show the original tracking code, and `duplicate: true` tells it the report already existed. Only the first submission gets 201.  
   [server/src/routes/reports.js](../server/src/routes/reports.js) · `createReport`

## Sessions across tabs

102. **How does the client react to a 401?**  
   The API helper fires `cityfix:session-ended` and still throws the error. It skips the event for `/auth/login` and `/auth/me`, so a wrong password or a failed session check won’t trigger an expiry notice. `AuthProvider` clears the user and sets `sessionEnded`. On a protected page, `RequireAuth` redirects to sign-in and saves the return address in `next`. The form announces the message with `role="status"`.  
   [client/src/api.js](../client/src/api.js) · `request` • [client/src/auth/AuthContext.jsx](../client/src/auth/AuthContext.jsx) · `AuthProvider` • [client/src/auth/RequireAuth.jsx](../client/src/auth/RequireAuth.jsx) · `RequireAuth` • [client/src/components/AuthForm.jsx](../client/src/components/AuthForm.jsx) · `AuthForm`

103. **How do tabs stay in sync without polling for session changes?**  
   After sign-in or sign-out, the tab sends just `'changed'` over `BroadcastChannel('cityfix-auth')`. Other tabs call `getMe()` with the shared session cookie to find out who is signed in. Each tab also checks when `visibilitychange` tells it that it’s visible again. This works even without `BroadcastChannel` and catches changes such as a server restart while the tab was hidden.  
   [client/src/auth/AuthContext.jsx](../client/src/auth/AuthContext.jsx) · `changeUser, refresh, onVisibilityChange` • [client/src/api.js](../client/src/api.js) · `getMe`

## Mobile header and display settings

104. **Why did we compact the mobile header, and how can we measure the difference?**  
   At 390 px wide, the old header took four rows and about 180 px of height, pushing the map halfway down the screen. Below 640 px, the controls share the first row and the four navigation links use the second. “Report” already opens the report form, so we can hide the big duplicate button. “Sign out” moves to the account or admin page. To repeat the measurement, set the browser viewport to 390 px, count the rows and read `document.querySelector('header').getBoundingClientRect().height` in the console. Check English and Bosnian, signed in and signed out.  
   [client/src/components/NavBar.jsx](../client/src/components/NavBar.jsx) · `NavBar` • [client/src/components/SignOutButton.jsx](../client/src/components/SignOutButton.jsx) · `SignOutButton`

105. **How does changing one font size make the whole interface larger?**  
   One `rem` equals the font size of the root `<html>` element. The Aa panel switches between `text-scale-1`, `text-scale-2` and `text-scale-3`, which set that size to 100%, 112.5% and 125% of the browser default. With a 16 px default, a `1rem` title becomes 16, 18 or 20 px. Tailwind also uses `rem` for spacing, so buttons gain room as their text grows.  
   [client/src/components/DisplaySettings.jsx](../client/src/components/DisplaySettings.jsx) · `DisplaySettings` • [client/src/index.css](../client/src/index.css) · `text-scale-1, text-scale-2, text-scale-3`

106. **How does high contrast work, and why apply it before the first paint?**  
   Tailwind reads the colors for muted text, borders and panels from CSS variables on `:root`. The `high-contrast` class on `<html>` changes those values, makes glass panels solid with light borders and thickens the focus ring. Map labels keep their own colors. A short script in `index.html` reads `cityfix-display` from local storage before the browser draws the page. With no saved contrast choice, it checks `prefers-contrast: more`. Applying both settings this early avoids a flash of the wrong colors and a jump in text size while React loads.  
   [client/tailwind.config.js](../client/tailwind.config.js) · `colors` • [client/src/index.css](../client/src/index.css) · `html.high-contrast` • [client/index.html](../client/index.html)

## Meaningful text and photo review

107. **What counts as meaningful report text?**  
   After the length check, a title needs at least one word and a description needs at least three. A word is a run of two or more Unicode letters, so č, ć, š, ž and đ count. At least half of the non-space characters must be letters. Six or more copies of the same character in a row fail the check. “Rupa na cesti kod škole” passes all three checks. “1231231231” meets the description length limit but contains no words.  
   [server/src/validation.js](../server/src/validation.js) · `meaningfulTextError` • [client/src/components/ReportDetails.jsx](../client/src/components/ReportDetails.jsx) · `invalidLength, meaningfulTextError, reportFieldError`

108. **Why check the text on the server if the form already checks it?**  
   The form gives immediate feedback and puts focus on the first invalid field. Anyone can skip the form and send a request directly to the API. The server checks the same rules before saving so every report has to pass them.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `submit` • [server/src/validation.js](../server/src/validation.js) · `reportError, meaningfulTextError`

109. **Who can see a resident’s photo while it waits for review?**  
   A new photo starts as `pending`. The server gives its URL only to the author and admins. Everyone else gets `photo: null`, so the report stays visible without a photo icon or image. Staff can approve the photo to make it public or confirm removal to delete it and notify the author through the bell. Older photos without a review status count as approved. Staff repair photos need no review.  
   [server/src/publicReport.js](../server/src/publicReport.js) · `publicReport` • [client/src/components/admin/PhotoReview.jsx](../client/src/components/admin/PhotoReview.jsx) · `PhotoReview` • [client/src/api.js](../client/src/api.js) · `reviewPhoto` • [client/src/components/NotificationBell.jsx](../client/src/components/NotificationBell.jsx) · `NotificationBell`

110. **Why do staff review photos instead of using automatic image recognition?**  
   A valid JPEG could show a perfectly good road. No simple rule can reliably tell whether the image shows the pothole described in the report. Staff can compare the photo with the report before publishing it. An external AI service would cost money and send residents’ photos to a third party. Image recognition was also outside the course.  
   [client/src/components/admin/PhotoReview.jsx](../client/src/components/admin/PhotoReview.jsx) · `PhotoReview` • [client/src/components/ReportPhotos.jsx](../client/src/components/ReportPhotos.jsx) · `ReportPhotos`

## Sample data in both languages

111. **Why is the sample data in two languages but new reports are not?**  
   The sample reports and updates have English and Bosnian versions so the demo works in both languages. Residents and staff write in their own language. CityFix keeps their reports and notes as written because automatic translation would need an external service.  
   [server/data/seed.json](../server/data/seed.json) • [server/src/publicReport.js](../server/src/publicReport.js) · `publicReport` • [server/src/notifications.js](../server/src/notifications.js) · `publicNotification`

## Demo interface (phase 13)

112. **How does the tracking page know which progress step is current?**  
   It reads the last history entry: its status (open, in progress or fixed) is the current step, and every step before it counts as reached. Each reached step shows the date of its latest history entry. If the last status is open but the history contains an earlier "fixed", the report was reopened, so a "Reopened on …" line keeps the timeline honest.  
   [client/src/components/ReportProgress.jsx](../client/src/components/ReportProgress.jsx) · `ReportProgress` • [client/src/components/ReportHistory.jsx](../client/src/components/ReportHistory.jsx) · `ReportHistory`

113. **Why is the before/after slider a normal range input?**  
   A real `<input type="range">` already works with the mouse, touch and arrow keys, and screen readers announce it. It lies invisibly over the two photos; its value sets `clip-path` on the after photo. A custom drag handle would need all of that rebuilt by hand.  
   [client/src/components/ReportPhotos.jsx](../client/src/components/ReportPhotos.jsx) · `ReportPhotos`

114. **Why does the heatmap use a second map source?**  
   The pin source is clustered: nearby reports are merged into one bubble. A heatmap needs every single report to measure density, so it gets its own non-clustered source with the same filtered reports. Reports with more support weigh a little more.  
   [client/src/map/clusters.js](../client/src/map/clusters.js) · `addReportLayers, syncReports, showHeatmap`

115. **How does the search find "ćevabdžinica" when someone types "cevabdzinica"?**  
   Both texts are lowercased and normalised with `normalize('NFD')`, which splits a letter like ć into c plus an accent mark; the marks are then removed (đ, which has no separate mark, becomes dj). The same filtered list feeds the list and the map. If the text is a place name (35 Sarajevo neighbourhoods with OpenStreetMap positions), the map goes there even without reports; otherwise it zooms to the matches. It waits half a second after the last key so it does not jump while someone types.  
   [client/src/pages/HomePage.jsx](../client/src/pages/HomePage.jsx) · `searchText, place` • [client/src/neighborhoods.js](../client/src/neighborhoods.js) · `neighborhoods` • [client/src/components/CityMap.jsx](../client/src/components/CityMap.jsx) · `HomeReports`

## Abuse protection (phase 14)

116. **How do you stop someone from making fake accounts to push a report up?**  
   Two limits. One network address can create three accounts per hour (429 after that). And an account younger than 24 hours cannot add “Me too” or say someone else’s repair is still broken (403, “New accounts can do this 24 hours after signing up”). A fake account would have to wait a day before it counts. The author can always reopen their own report.  
   [server/src/routes/auth.js](../server/src/routes/auth.js) · `newAccounts` • [server/src/auth.js](../server/src/auth.js) · `isNewAccount` • [server/src/store.js](../server/src/store.js) · `markStillBroken`

117. **Why is the limiter in memory and not in the database?**  
   It only needs to remember the last 15–60 minutes, and one server answers every request. A restart clears the counters, which only gives an attacker a fresh 5 attempts. With several servers we would move the counters to a shared store.  
   [server/src/limiter.js](../server/src/limiter.js) · `createLimiter`

118. **Can you tell which staff member closed a report?**  
   Yes. Every status change stores `by` with the user's id, name and role. `publicReport` sends the name only to staff, so the tracking page shows “by Lejla Hadžić (staff)” to admins and nothing to residents.  
   [server/src/store.js](../server/src/store.js) · `applyStatusChange` • [server/src/publicReport.js](../server/src/publicReport.js) · `publicReport`

119. **The staff password is in the public README. Isn't that a hole?**  
   It is a demo password for the class demo only, and the README says so. For a real installation you set `CITYFIX_ADMIN_PASSWORD` in `server/.env` (git-ignored) before seeding; the seed then uses it instead of the public one.  
   [server/scripts/seed.js](../server/scripts/seed.js) · `seedDatabase`

## Report steps, loading, toasts, light theme and React tests (phase 15)

120. **How does the step-by-step report form remember what you typed when you go back?**  
   There is still one `<form>` and all values live in `ReportForm`'s state; only the visible step changes. Next checks just the current step with the same rules as before and focuses the first problem. The form's submit handler moves forward on steps 1–3 (so Enter in the title goes forward) and sends the report only on step 4.  
   [client/src/pages/ReportPage.jsx](../client/src/pages/ReportPage.jsx) · `next, handleSubmit` • [client/src/components/ReportSteps.jsx](../client/src/components/ReportSteps.jsx) · `ReportSteps` • [client/src/components/ReportReview.jsx](../client/src/components/ReportReview.jsx) · `ReportReview`

121. **Why do skeletons still contain the text "Loading reports…"?**  
   The grey blocks are only for sighted users (`aria-hidden`). Screen readers would hear nothing, so the old sentence stays as hidden text inside `role="status"`. The pulse stops when the reader asks for reduced motion.  
   [client/src/components/Skeleton.jsx](../client/src/components/Skeleton.jsx) · `ReportsSkeleton`

122. **How do toasts reach screen-reader users without stealing focus?**  
   One live region (`role="status"`, `aria-live="polite"`) is always on the page; new messages are added inside it, so they are read when the reader is free. Focus never moves. Each message hides after 4 seconds and has a close button.  
   [client/src/components/Toast.jsx](../client/src/components/Toast.jsx) · `ToastProvider, useToast`

123. **How does the light theme work without rewriting every component?**  
   Tailwind's colours (`night`, `light`, `panel`, `muted`, accents, `on-accent`, `danger`) point to CSS variables. The `light` class on `<html>` swaps the variable values, so the same class names give the other theme. A small script in index.html sets the class before React loads, so there is no dark flash.  
   [client/src/index.css](../client/src/index.css) · `html.light` • [client/tailwind.config.js](../client/tailwind.config.js) · `colors` • [client/src/components/DisplaySettings.jsx](../client/src/components/DisplaySettings.jsx) · `DisplaySettings`

124. **How do you test React components?**  
   Vitest runs the tests in jsdom (a browser imitation in Node) and Testing Library renders components and finds elements by role and label, the way a user or screen reader does. The API module is mocked with `vi.mock`, and the map is replaced by a small stand-in. 39 tests cover the report steps, the meaningful-text rule, Me too, toasts, translations, progress steps, display settings and home search. `npm test` runs server and client tests; CI runs them on every push.  
   [client/src/pages/ReportPage.test.jsx](../client/src/pages/ReportPage.test.jsx) • [client/src/test/setup.js](../client/src/test/setup.js) • [client/vite.config.js](../client/vite.config.js) · `test`

