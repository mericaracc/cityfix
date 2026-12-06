# CityFix — working notes

- SPEC.md is the single source of truth. Change it first, then code.
- Orchestration: main loop (Fable when selected) writes specs, splits work, merges reports.
  Sub-agents: Opus by default (explicit `model: 'opus'`), Sonnet for mechanical work.
- Every team member must be able to explain the code: simplest readable solution wins.
- Commit messages: short, imperative, English.

## Where we are
- 2026-12-05: server (30 tests) + client (8 pages) done, e2e verified, commit 72254dc. Dev: client :5180, server :4000.
- Review lane: ~86→~90/100, commit ed13186. Docs: README, docs/STUDY_GUIDE.md (68 Q&A), docs/DEMO_SCRIPT.md (stats are [TODO: find source]).
- Pushed: https://github.com/mericaracc/cityfix (PUBLIC, main, 155e116). Before demo: change server/.env token, clear browser storage, reseed.
- v2.1: map always visible (Home + Browse, skip link); Sarajevo stats S1–S4 in DEMO_SCRIPT (UNDP 60k figure seen only via search: confirm in browser).
- v2 Sarajevo + map: commit 8285518, 39 tests.
- v3 (F1 nearby reports, F2 before/after photo, F3 display settings, F4 ESLint 9 + GitHub Actions CI): 55 tests, `npm run lint` clean, docs refreshed.
- v6 clean app look (branch redesign-clean): flat white cards, gray-200 borders, one sans font, red accent only; replaces v4 Swiss + Broadsheet. Lint 0, 66 tests, build clean.
- 2026-12-06: v6 clean look + v7 accounts/two portals (public + staff portal, scrypt passwords, in-memory sessions) approved by the user and being merged into main. Docs refreshed: STUDY_GUIDE (104 Q&A), DEMO_SCRIPT (staff Amra + resident Emir flow), README.
