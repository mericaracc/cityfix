# Accessibility audit — CityFix

Measured on 12 December 2026 on the development build (`npm run dev`), Chrome, desktop 1400 px.
Standard: WCAG 2.2 level AA.

## Results

| Check | Tool | Pages | Result |
|---|---|---|---|
| Lighthouse accessibility score | Lighthouse 13.8 | Home, Track form, Track result, City status, Sign in, Register, Admin sign in | **100 / 100** on every page, 0 failed audits |
| Automated WCAG 2.0/2.1/2.2 A + AA and best-practice rules | axe-core (the engine inside Lighthouse) | 8 pages × English and Bosnian, signed in as a resident | **0 violations** |
| Same rules, states a page load does not show | axe-core | Notification panel open, report form after an empty submit, admin queue, admin status panel open | **0 violations** |
| Visible keyboard focus | Script: focus every focusable element, check outline or ring | 7 pages, 204 elements | **204 / 204** have a visible focus indicator |
| Reflow at 320 px (= 400 % zoom, WCAG 1.4.10) | Page in a 320 px frame | 7 pages | No horizontal page scrolling. The City status table scrolls inside its own box (allowed for data tables) |
| Keyboard: notification panel | Manual | Navbar | Opens from the bell, Esc closes it, focus returns to the bell |
| Form errors | Manual + accessibility tree | Report form | Focus moves to the first problem; every error is linked to its field with `aria-describedby` and announced with `role="alert"` |

## Problems found and fixed during the audit

1. **Language buttons** said "EN" / "BS" on screen but were named "English" / "Bosanski"
   for assistive technology. A voice-control user saying "click BS" found nothing
   (WCAG 2.5.3 Label in Name). Now the name starts with the visible text: "BS (Bosanski)".
2. **Category error** on the report form was shown but not linked to the category
   buttons, so a screen reader did not read it with them. The fieldset now points to the
   error with `aria-describedby`.

## What automated tools cannot prove

Automated rules find roughly a third of real accessibility problems. Still to do by
people before the presentation: a full report with VoiceOver (Cmd+F5 on a Mac) and a
check on a real phone with large text. The map itself is visual; every report on it is
also in the text list and reachable with **Skip map to recent reports**.

## How to repeat the measurement

```bash
npm run dev                      # client on http://localhost:5180
npx lighthouse http://localhost:5180/ --only-categories=accessibility --view
```
For axe-core, install the free "axe DevTools" browser extension, open a page and run
"Scan all of my page". Check signed-in pages (report form, My reports, admin) too.
