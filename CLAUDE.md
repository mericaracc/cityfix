# CityFix — working notes

- SPEC.md is the single source of truth. Change it first, then code.
- Orchestration: Claude writes specs, splits work and verifies; Codex implements in lanes; Gemini reviews.
- Every team member must be able to explain the code: simplest readable solution wins.
- Commit messages: short, imperative, English.

## Where we are
- 2026-12-11: v8 clean rewrite on branch `v8-rebuild` (merged into `main` and pushed on 2026-12-12, 819f97b).
  Design chosen: Codex D "Night map" (docs/design/codex-D-night-dashboard.png; all round-1
  mockups in ~/cityfix-design/round1). Phase 1 = server + design system + home map + resident/admin sign-in.
  Ignored files of the old app backed up in ~/cityfix-yedek-2026-12-11.
- 2026-12-11 phase 2: report (/report), tracking (/track/:code), "me too" support, My reports, smaller type.
  46 server tests. Dev check on :5181 because an old Vite process (Dec 6) holds :5180.
  Codex review findings NOT fixed yet (judged too heavy for now): cross-tab account switch, 401 → sign-out
  in client, persisted per-hour report quota, idempotent submit. Gemini free tier = 20 requests/day.
- 2026-12-12 phase 3: admin status updates (queue with tabs/filter, inline update panel, public notes in history). 55 tests.
- 2026-12-12 phase 4: before/after photos (multer, magic-byte check, uploads git-ignored) + public City status page. 66 tests.
- 2026-12-12 docs: README, docs/STUDY_GUIDE.md (88 Q&A, file refs verified), docs/DEMO_SCRIPT.md.
- 2026-12-12 map v2: Leaflet → MapLibre GL + OpenFreeMap dark (3D buildings, clusters, neon glyph pins) on all three maps, 0caffec. vite.config excludes maplibre-gl from optimizeDeps (else "Worker failed to load" in dev). JS bundle 1.3 MB (warning only).
- 2026-12-12 phase 5: notification bell (polling 60 s), "still broken" (author or 2 residents reopen), EN/BS language (bs.js, English sentence = key). 74 tests. Intl uses hr-BA in Bosnian mode (Chrome's bs data is incomplete), dates numeric. STUDY_GUIDE now 94 Q&A. Bosnian not yet reviewed by Gemini (quota) — Claude reviewed it.
- 2026-12-12 phase 6: photo metadata stripped (server/src/stripMetadata.js, JPEG/PNG/WebP, no library), verified with real GPS photos. Accessibility audit in docs/ACCESSIBILITY.md: Lighthouse 100, axe 0 violations EN+BS, 2 fixes (language button names, category error link). 82 tests, STUDY_GUIDE 98 Q&A.
- 2026-12-12 phase 7: react-router 7 + Vite 8 (npm audit 0); quota counted from stored reports in the queued write; requestId idempotent submit; 401 → session-ended sign-out; BroadcastChannel + visibilitychange tab sync; GitHub Actions CI (.github/workflows/ci.yml). 89 tests, STUDY_GUIDE 103 Q&A.
- 2026-12-12 phase 8–9: mobile header 2 rows (97 px), Aa display settings (text 100/112.5/125 %, high contrast via CSS vars), demo:reset (refuses while server listens). Review (40 findings, ~/cityfix-design/lanes/review-findings.md): bugs fixed by Claude c633fb6 + 2c963c2 (map error boundary MapSlot, PickerMap split, PNG/WebP checks, old after photo deleted, queue refetch, HomePage keyed by user). Refactors (done in phase 10): 9 withReport, 10 statuses.js, 11 useFetch, 14/21 test helpers, 27 stripJpeg helpers, 28 saveCleanPhoto, 29 syncReports, 30 TrackPage split, 31 LocationPicker, 32 split api.test.js. Then docs/CODE_TOUR.md. 91 tests.
- 2026-12-12 phase 10: Codex refactors 3620947 (tests split into 6 files + helpers.js, test script limited to test/*.test.js; withReport, saveCleanPhoto, statuses.js, useFetch, ReportInfo/Photos/History). docs/CODE_TOUR.md (15 stops, refs verified) and docs/SOURCES.md (3 figures read in the original). 91 tests. Next: presentation deck.
- 2026-12-12 phase 11: meaningful text rule (server validation.js + client mirror in ReportDetails.jsx: ≥ minWords words of 2+ letters, letters ≥ half, no 6× repeat) and photo review (photoStatus pending → admin Approve/Remove, PATCH /api/admin/reports/:code/photo, removal notifies author, PhotoReview.jsx). 99 tests, STUDY_GUIDE 110 Q&A.
- 2026-12-12 phase 12: map credit translated; bilingual seed (translations.bs on seed reports, history notes, notifications); api.js sends Accept-Language, app.js sets req.language, publicReport/publicNotification pick bs; Routes keyed by language. New user text stays as written. 104 tests, STUDY_GUIDE 111 Q&A.
- 2026-12-12 phase 13: progress steps (ReportProgress.jsx), before/after slider (range input + clip-path), Your impact card (ImpactCard.jsx), heatmap (second non-clustered source), home search/status/sort (accent-insensitive; map fits matches). Demo photos server/data/seed-photos copied by seed for CF-3CYQ9B (generated with Codex image_gen). 106 tests, STUDY_GUIDE 115 Q&A.
- 2026-12-12 accessibility re-measured after phase 13: Lighthouse 100 on 7 pages (home mobile+desktop), axe 0 on 22 new screens EN+BS, focus 151/151, 320 px OK. Fix: Pins/Heatmap switch moved above the map (covered a pin on phones, WCAG 2.5.8), clusterMaxZoom 15. 4a2c16f.
- 2026-12-12 phase 14 abuse protection: limiter.js; lockout per ip|email (5) + per ip (20); 3 accounts/ip/hour; accounts < 24 h cannot me-too or reopen others' reports; history `by` (staff-only in publicReport); CITYFIX_ADMIN_PASSWORD for seed. Pushed to main 07f1384, CI green. 110 tests, STUDY_GUIDE 119 Q&A.
- 2026-12-12 phase 15 (Codex lanes A–D): 4-step report form (ReportSteps/ReportReview), skeletons + toasts (Skeleton.jsx, Toast.jsx), light theme (CSS variables, html.light, map stays dark), React tests (vitest + Testing Library + jsdom, user-approved; 39 tests; root npm test runs both). axe 0 on 26 screen/theme combos, Lighthouse 100. 110 server + 39 client tests, STUDY_GUIDE 124 Q&A.
- Vite gotcha: after installing new dev deps, the running dev server may load two React copies (blank page, "useLanguage(...) is null") → restart Vite.
- 2026-12-12 course-stack migration decided (slides ~/Desktop/website teach React+TS+Vite, Express+Prisma+PostgreSQL, CSS Modules). Presentation 27 Dec. Branch `v9-course-stack` (main untouched until all phases pass).
- 2026-12-12 phase 16: server in TypeScript (tsx runs it, `tsc --noEmit` = lint) + Prisma 7.10.1 + PostgreSQL 17 (schema: User, Report, StatusChange, Support, StillBrokenVote, Notification; 51 placeholder supporters are users that cannot sign in). 110 server tests on a real `cityfix_test` DB (files run one at a time). Local Postgres: `pg_ctl -D /opt/homebrew/var/postgresql@17 start` (not a brew service). server/.env has DATABASE_URL + TEST_DATABASE_URL (git-ignored). Next: phase 17 client TypeScript + simplifications.
