# How CityFix works

CityFix has two development processes in one Git repository. React renders the interface. Express checks each request and owns the data. Each package has its own dependencies and can restart independently.

## Start the application

Follow the [first-run instructions](../README.md#run-locally) once. Open two terminals in the repository root.

| Terminal | Start | Expected result |
| --- | --- | --- |
| Backend | `npm run dev:backend` | Express listens on port 4000. Open [/api/health](http://localhost:4000/api/health). |
| Frontend | `npm run dev:frontend` | Vite serves [CityFix](http://localhost:5180). Open the [proxied health check](http://localhost:5180/api/health). |

Both checks should return `{"ok":true}`. Inside either package directory, the equivalent command is `npm run dev`. From the root, `npm run dev` launches both processes together. Run one setup at a time.

```text
Browser
  └─ localhost:5180 · Vite
       ├─ React pages, components, CSS and client updates
       └─ /api/* and /uploads/* · reverse proxy
            └─ localhost:4000 · Express
                 ├─ routes → session and role checks → validation
                 ├─ SQLite · server/data/cityfix.db
                 └─ reviewed photos · server/uploads/
```

The browser uses relative URLs such as `/api/reports`. [Vite](../client/vite.config.ts) forwards those requests and cookies. The browser sees one origin even though two processes handle the work. MapLibre also loads map tiles from external providers. A tile service can fail while the local API still works.

## Follow a report through the code

1. [ReportPage](../client/src/pages/ReportPage.tsx) collects a location, category, details and optional photo. [api.ts](../client/src/api.ts) sends the request to `POST /api/reports`.
2. [index.ts](../server/src/index.ts) starts the listener. [app.ts](../server/src/app.ts) mounts the [report router](../server/src/routes/reports.ts) at `/api/reports`. The router loads the session and requires a resident before accepting an upload.
3. [uploads](../server/src/uploads/uploads.ts) checks the file and removes metadata. [validation](../server/src/validation/validation.ts) checks the fields. The server uses the signed-in resident's ID.
4. [store.ts](../server/src/database/store.ts) writes the report. [database.ts](../server/src/database/database.ts) opens SQLite and defines tables. [notifications](../server/src/notifications/notifications.ts) handles inbox updates.
5. [publicReport](../server/src/reports/publicReport.ts) selects fields the viewer can see. A new report returns HTTP 201. Repeating the same request ID can return the original report with HTTP 200.
6. [TrackPage](../client/src/pages/TrackPage.tsx) reads a report by code. [CityMap](../client/src/components/CityMap.tsx) displays reports on the street or satellite layer.

## Who may access the admin panel?

[RequireAuth](../client/src/auth/RequireAuth.tsx) handles page navigation. The [admin router](../server/src/routes/admin.ts) independently runs `loadUser`, `requireUser` and `requireAdmin` before every handler. [Session code](../server/src/auth/auth.ts) reads the cookie and looks up the user. [Login limits](../server/src/auth/limiter.ts) restrict repeated attempts.

| Visitor | Direct visit to `/admin` | `GET /api/admin/summary` |
| --- | --- | --- |
| Guest or expired session | Admin sign-in | 401 |
| Resident | Admin sign-in | 403 |
| Administrator | Dashboard | 200 |

[Admin tests](../server/test/admin.test.ts) check all six routes with guest, resident and revoked admin sessions. The API tests create an Express app directly and use `server/data/cityfix-test.db`. They run serially because the files share that test database.

## Debug one layer at a time

| Symptom | First check |
| --- | --- |
| Both health checks fail | Read the backend terminal and check port 4000. |
| Only the Vite check fails | Check port 5180 and the two proxy targets in Vite. If you override `PORT`, update both targets. |
| The page opens but an action fails | Inspect the request path, status and JSON response in the browser Network panel. Then find the matching Express router. |
| Sign-in is requested after a restart | Express keeps sessions in memory. Sign in again. SQLite retains reports. |
| The interface looks outdated on port 4000 | Use port 5180 for live edits. Express serves the last build when it exists. |

For a single-server demonstration, stop both development processes, run `npm run build`, then `npm start`. Express serves the built interface, API and uploads from port 4000. This mode does not run Vite.
