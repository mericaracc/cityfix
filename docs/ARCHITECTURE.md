# How CityFix works

CityFix has two development processes in one Git repository. React renders the interface. Express checks each request and owns the data. Each package has its own dependencies and can restart independently.

## Start the application

Follow the [first-run instructions](../README.md#run-locally) once. Open two terminals in the repository root.

| Terminal | Start | Expected result |
| --- | --- | --- |
| Backend | `npm run dev:backend` | Express listens on port 4000. Open [/api/health](http://127.0.0.1:4000/api/health). |
| Frontend | `npm run dev:frontend` | Vite serves [CityFix](http://127.0.0.1:5180). Open the [proxied health check](http://127.0.0.1:5180/api/health). |

Both checks should return `{"ok":true}`. Inside either package directory, the equivalent command is `npm run dev`. From the root, `npm run dev` launches both processes together. Run one setup at a time.

```text
Browser
  └─ 127.0.0.1:5180 · Vite
       ├─ React pages, components, CSS and client updates
       └─ /api/* and /uploads/* · reverse proxy
            └─ 127.0.0.1:4000 · Express
                 ├─ routes → session and role checks → validation
                 ├─ SQLite · backend/data/cityfix.db
                 └─ reviewed photos · backend/uploads/
```

The browser uses relative URLs such as `/api/reports`. [Vite](../frontend/vite.config.ts) forwards those requests and cookies. The browser sees one origin even though two processes handle the work. MapLibre also loads map tiles from external providers. A tile service can fail while the local API still works.

## Follow a report through the code

1. [ReportPage](../frontend/src/pages/ReportPage.tsx) collects a location, category, details and optional photo. [api.ts](../frontend/src/api.ts) sends the request to `POST /api/reports`.
2. [index.ts](../backend/src/index.ts) starts the listener. [app.ts](../backend/src/app.ts) mounts the [report router](../backend/src/routes/reports.ts) at `/api/reports`. The router loads the session and requires a resident before accepting an upload.
3. [uploads](../backend/src/uploads/photoStorage.ts) checks the file and removes metadata. [validation](../backend/src/validation/fields.ts) checks the fields. The server uses the signed-in resident's ID.
4. [store.ts](../backend/src/database/store.ts) writes the report. [connection.ts](../backend/src/database/connection.ts) opens SQLite. [schema.ts](../backend/src/database/schema.ts) creates the tables. [notifications](../backend/src/notifications/inbox.ts) handles inbox updates.
5. [publicReport](../backend/src/reports/publicReport.ts) selects fields the viewer can see. A new report returns HTTP 201. Repeating the same request ID can return the original report with HTTP 200.
6. [TrackPage](../frontend/src/pages/TrackPage.tsx) reads a report by code. [CityMap](../frontend/src/components/CityMap.tsx) displays reports on the street or satellite layer.

## Read the code by task

| Task | Where to start | What to look for |
| --- | --- | --- |
| Use the main action | [NavBar](../frontend/src/components/NavBar.tsx) | `useMobileMenu` follows the 640 px breakpoint. The action moves into the menu on a phone. Staff see Admin. Residents and guests see Report a problem. |
| Submit a report | [ReportPage](../frontend/src/pages/ReportPage.tsx) and [fields](../backend/src/validation/fields.ts) | `firstInvalidField` helps the user correct one step. The server validates the request independently. `readImpact` accepts empty optional fields and rejects duplicate or unknown choices. |
| Read the map and list | [HomePage](../frontend/src/pages/HomePage.tsx) | `filterReports` searches the text, applies the category and counts all statuses in that category. The status filter limits the visible results. Both the map and list use those results. |
| Load related records | [store](../backend/src/database/store.ts) | `reportList` groups up to 500 reports at a time. `loadHistory`, `loadVotes` and `loadImpacts` match rows by report ID. Separate queries avoid counting a vote twice when a report has two history entries. |
| Review and export | [ReportQueue](../frontend/src/components/admin/ReportQueue.tsx) and [queueTools](../frontend/src/components/admin/queueTools.ts) | `queueRows` scores each visible report once per render. It sorts a new list so staff can restore server order. CSV export follows the displayed filters and order. |
| Volunteer | [CommunityPage](../frontend/src/pages/CommunityPage.tsx) | `EventAction` uses the Sarajevo date and role. Residents can join today. Staff can record results today or later. Completed events show their results. |

## Who may access the admin panel?

[RequireAuth](../frontend/src/auth/RequireAuth.tsx) handles page navigation. The [admin router](../backend/src/routes/admin.ts) independently runs `loadUser`, `requireUser` and `requireAdmin` before every handler. [Session code](../backend/src/auth/session.ts) reads the cookie and looks up the user. [Login limits](../backend/src/auth/limiter.ts) restrict repeated attempts.

| Visitor | Direct visit to `/admin` | `GET /api/admin/summary` |
| --- | --- | --- |
| Guest or expired session | Admin sign-in | 401 |
| Resident | Admin sign-in | 403 |
| Administrator | Dashboard | 200 |

[Admin tests](../backend/test/admin.test.ts) check all six routes with guest, resident and revoked admin sessions. The API tests create an Express app directly and use `backend/data/cityfix-test.db`. They run serially because the files share that test database.

## How the database stays consistent

- Tables are created with `CREATE TABLE IF NOT EXISTS`, as in the course. When the table structure changes, delete the `.db` file in `backend/data` and run `npm run seed`. A database from before 23 December 2026 stops the server with that message. CityFix uses no migrations and no transactions.
- To display a list, [reportList](../backend/src/database/store.ts) groups up to 500 report IDs per batch. It loads history, support votes, reopening votes and impact data by table. A JavaScript Map associates each row with its report. Only public fields leave the API.
- Development uses `cityfix.db`. The presentation uses `cityfix-demo.db`, a separate photo folder and a different cookie name because browser cookies share a host across ports. Start it with `npm run demo` and open [the demo](http://127.0.0.1:5182). The [presentation script](DEMO_SCRIPT.md) includes the expected counts.

## Debug one layer at a time

| Symptom | First check |
| --- | --- |
| Both health checks fail | Read the backend terminal and check port 4000. |
| Only the Vite check fails | Check port 5180 and the two proxy targets in Vite. If you override `PORT`, update both targets. |
| The page opens but an action fails | Inspect the request path, status and JSON response in the browser Network panel. Then find the matching Express router. |
| Sign-in is requested after a restart | Express keeps sessions in memory. Sign in again. SQLite retains reports. |
| Port 4000 shows no page | Expected. The backend only answers `/api` and `/uploads`. Open the frontend on port 5180. |

The backend never serves the React pages. `npm run build` only checks and bundles the frontend into `frontend/dist/`; CI uses it to prove the frontend compiles.
