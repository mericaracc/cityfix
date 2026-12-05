# CityFix — working notes

- SPEC.md is the single source of truth. Change it first, then code.
- Orchestration: main loop (Fable when selected) writes specs, splits work, merges reports.
  Sub-agents: Opus by default (explicit `model: 'opus'`), Sonnet for mechanical work.
- Every team member must be able to explain the code: simplest readable solution wins.
- Commit messages: short, imperative, English.

## Where we are
- 2026-12-05: server (26 tests) + client (8 pages) done, e2e verified, commit 72254dc. Dev: client :5180, server :4000.
- Next: AI-grader review+fix lane running → README + docs/STUDY_GUIDE.md → demo script → GitHub repo (ask user first).
