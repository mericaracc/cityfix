# Accessibility audit — CityFix

## Responsive regression check · 23 December 2026

Chrome ran the local development build at 320×568, 360×800, 390×844,
430×932, 640×860, 768×1024, 844×390, 1024×768, 1366×768, 1440×900
and 1920×1080. Each viewport used two profiles, English with normal text
and Bosnian with extra-large text, light theme and high contrast.

| Session | Views checked |
| --- | --- |
| Guest | Home, tracking form, tracking result, community, awareness, status, resident sign-in, registration, staff sign-in, report prompt and missing page |
| Resident | Report form and account |
| Admin | Dashboard |

The 308 combinations had no page-wide horizontal overflow. The checks used
browser viewport emulation. They cover layout only and do not establish
WCAG conformance or native Safari behavior.

To repeat the interaction checks after a layout change, use the [demo accounts](../README.md#demo-accounts).

1. Resize across 639 and 640 px. Check that only one report link exists in the header and that it opens the report page.
2. With extra-large text at 1024×768, scroll to the bottom of the map. Check that the map credits and satellite button remain reachable and the report list scrolls independently.
3. At 320, 390, 768, 844 and 1366 px, select a neighborhood, pick a category, type a title and description, then review the report. Go back and check the text is intact. Stop before submission.
4. Visit `/admin` directly as guest, resident and administrator. Compare the result with the [access table](ARCHITECTURE.md#who-may-access-the-admin-panel).

## Earlier accessibility measurements

Measured on 12 December 2026 on the development build (`npm run dev`), Chrome, desktop 1400 px.
Re-measured the same day after phase 13 (photo review, progress steps, before/after slider,
heatmap, search and filters, place search), with the same tool versions. Results below are the re-measurement.
Standard: WCAG 2.2 level AA.

## Results

| Check | Tool | Pages | Result |
|---|---|---|---|
| Lighthouse accessibility score | Lighthouse 13.8 | Home (mobile and desktop), Track form, Track result, City status, Sign in, Register, Admin sign in | **100 / 100** on every page, 0 failed audits |
| Automated WCAG 2.0/2.1/2.2 A + AA and best-practice rules | axe-core (the engine inside Lighthouse) | 8 pages × English and Bosnian, signed in as a resident | **0 violations** |
| Same rules, states a page load does not show | axe-core | Notification panel open, report form after an empty submit, admin queue, admin status panel open | **0 violations** |
| Same rules, phase 13 screens | axe-core 4 | Home with heatmap, home search with no results, home and track page at 390 px, before/after slider, Your impact card, pending photo seen by its author, admin photo review and its remove step — English and Bosnian | **0 violations** on 22 screens |
| Visible keyboard focus | Script: focus every focusable element, check outline or ring | 7 pages, 204 elements (first audit); Home, Track result, City status, Sign in again after phase 13, 151 elements | **204 / 204** and **151 / 151** have a visible focus indicator |
| Reflow at 320 px (= 400 % zoom, WCAG 1.4.10) | Page in a 320 px frame | 7 pages | No horizontal page scrolling. The City status table scrolls inside its own box (allowed for data tables) |
| Keyboard: notification panel | Manual | Navbar | Opens from the bell, Esc closes it, focus returns to the bell |
| Form errors | Manual + accessibility tree | Report form | Focus moves to the first problem; every error is linked to its field with `aria-describedby` and announced with `role="alert"` |

## Phase 15: light theme, report steps, toasts

Measured on 12 December 2026 after phase 15 (step-by-step report form, skeleton loading, toasts,
light theme). axe-core on 26 screen/theme combinations — home, tracking, City status, report form
after an empty Next, My reports, a toast on screen, admin queue and its update panel — in light
theme (standard and high contrast) and dark theme (standard and high contrast): **0 violations**.
Lighthouse accessibility on the 7 public pages in the default dark theme: **100 / 100**.
Light-theme colour pairs (Lighthouse cannot switch the theme, so these were calculated and then
checked by axe in the browser): body text 16.6:1, muted text 7.1:1, accents 5.0–7.1:1 on white,
error text 6.0:1, borders ≥ 3.3:1, focus rings ≥ 3.2:1. Since 13 December the map follows the theme
(light Positron map in light theme); the pins keep their dark centres, and every report is also in the text list.

## Final measurement after phases 16–18

Measured on 13 December 2026 after the move to TypeScript and CSS Modules
(the styles were rewritten by hand, so everything was measured again). Tools: axe-core 4.14,
Lighthouse 13.8, headless Chrome, scripted with Puppeteer.

| Check | Scope | Result |
|---|---|---|
| axe-core, WCAG 2.0/2.1/2.2 A + AA and best practices | 16 screens (home, search with no results, heatmap, display panel, City status, track form and result, sign in, register, admin sign in, report form after an empty Next, My reports, notification panel, track page signed in, admin queue, admin update panel) × 5 variants (English dark, Bosnian dark, English light, light + high contrast + 125 % text, dark + high contrast + 112.5 % text) × 2 widths (1400 and 390 px) = 160 runs | **0 violations** |
| Lighthouse accessibility | Home (mobile and desktop), Track form, Track result, City status, Sign in, Register, Admin sign in | **100 / 100** on all |
| Visible keyboard focus | 6 pages × dark and light theme, Tab through every element | **322 / 322** visible |
| Reflow at 320 px | 5 public pages at 100 % and 125 % text | No horizontal page scroll after one fix (below) |
| Looks unchanged | Screenshots of 7 pages × 2 widths × 3 themes and 24 open-panel, focus and form-error states, compared pixel by pixel with the phase 17 build | Identical apart from anti-aliasing noise |

## Check before the presentation

Measured on 26 December 2026 with axe-core in headless Chrome, using the WCAG 2.0/2.1/2.2 A + AA
and best-practice rules. This is the figure on the accessibility slide.

- **Pages (11):** home, track (form and result), Community, Awareness, City status, sign in, register,
  admin sign in, report form, account and the admin queue.
- **Variants (2):** English, dark theme, 1280 px, and Bosnian, light theme, 390 px.
- **Result:** 26 checks, **0 violations**. The track form and result were checked separately, and
  Community was checked both signed out and signed in.

## Problems found and fixed during the audit

1. **Language buttons** said "EN" / "BS" on screen but were named "English" / "Bosanski"
   for assistive technology. A voice-control user saying "click BS" found nothing
   (WCAG 2.5.3 Label in Name). Now the name starts with the visible text: "BS (Bosanski)".
2. **Category error** on the report form was shown but not linked to the category
   buttons, so a screen reader did not read it with them. The fieldset now points to the
   error with `aria-describedby`.

3. **Map view buttons covered a pin** (found in the re-measurement). On a phone-sized
   screen the "Pins | Heatmap" switch sat on top of the map and hid most of one pin, so
   the pin was too small to tap (WCAG 2.5.8 Target Size, Lighthouse 97 on mobile). The
   switch now sits in a bar above the map, and pins cluster up to zoom 15 so two pins
   never overlap at the opening view. Lighthouse is back to 100 on mobile and desktop.

4. **Hidden chart table widened City status** (found in the final measurement; it was
   already there before phase 16). The bar chart has a table for screen readers that is
   hidden visually. Browsers ignore `width: 1px` on a table, so at 320 px with 125 % text the
   page scrolled sideways (WCAG 1.4.10 Reflow). The hidden box is now a `div` around the table
   (`frontend/src/pages/StatusPage.tsx`).

## What automated tools cannot prove

Automated rules find roughly a third of real accessibility problems. Still to do by
people before the presentation: a full report with VoiceOver (Cmd+F5 on a Mac) and a
check on a real phone with large text. The map itself is visual; every report on it is
also in the text list and reachable with **Skip map to recent reports**.

## How to repeat the measurement

```bash
npm run dev                      # client on http://localhost:5180, server opens SQLite automatically
npx lighthouse http://localhost:5180/ --only-categories=accessibility --view
```
For axe-core, install the free "axe DevTools" browser extension, open a page and run
"Scan all of my page". Check signed-in pages (report form, My reports, admin) too.
