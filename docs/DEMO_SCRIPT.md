# CityFix Demo Script (about 7 minutes)

Three speakers: **A** (problem and solution), **B** (citizen demo), **C** (city side,
accessibility, impact). Times are targets; rehearse with a stopwatch at least twice.

The demo uses the seeded data (18 example reports at real places in Sarajevo; the footer says
"Demo data — the seeded reports are examples, not real reports") plus one report created live.
All names and numbers below come from `server/data/seed.json`.

---

## Part 1: Speaker A, problem and solution (0:00 to 1:40)

**Story (about 45 s).** Open with a relatable scene, for example:

> "Imagine Amra. She uses a wheelchair, and every day on her way through Marijin Dvor she has to
> cross Titova at the tram stop. The curb is high and there is no ramp, so she has to roll into
> the road to reach the tram. She doesn't know who to tell, and the last time someone reported
> something like this, nobody ever heard back. Most people walking past don't even notice the
> problem, because it doesn't affect them."

(Amra is our made-up character. The seeded report "Missing curb ramp at Marijin Dvor crossing",
CF-JH3T28, district Centar, reported by Emir, is exactly her problem; we will show it later.)

**Why it matters (about 30 s).** Pick two or three of these (sources checked December 2026; full
citations in the "Sources" section at the end of this file):

**Sarajevo first** (lead with these, then add one global figure):

- **S1. About 1 in 7 people in our canton.** "UNDP estimates that around 60,000 people with
  disabilities live in Sarajevo Canton" [5], in a canton of 413,593 people at the 2013 census [6],
  roughly 14%. (UNDP calls it an estimate; it is not a census count.)
- **S2. The canton is already building ramps.** UNDP reports that Sarajevo Canton has been
  removing physical barriers since 2019, mainly by building access ramps [5]. CityFix shows where
  the next ramp is needed and lets residents follow it until it is built.
- **S3. Rubbish is a national problem.** The European Environment Agency counts more than 1,400
  illegal dumpsites in Bosnia and Herzegovina [7] (country-wide; no cantonal count was found).
- **S4. The canton wants exactly this.** In September 2026 Sarajevo Canton's inspection
  administration announced it is preparing a digital complaints centre where citizens follow each
  report with a system-issued code [8]. CityFix is a working prototype of that idea, open to
  everyone and on a map.

**Global evidence:**

1. **Accessibility affects 1 in 6 people.** "The WHO estimates that 1.3 billion people, about 16%
   of the world's population, live with a significant disability." [1]
2. **Feedback makes people report again.** "A study of almost 400,000 FixMyStreet users in the UK
   found that people whose first report was actually fixed were 57% more likely to submit a second
   one." [2] This is the strongest argument for CityFix's tracking code and public status timeline.
3. **The volume is real.** "In New York City, residents filed 22,887 pothole complaints to 311
   between 1 January and 21 March 2026 alone, more than double the same period a year earlier." [3]
   (Press analysis of 311 data; say "according to a New York Post analysis".)
4. **Broken lights are a safety issue, not cosmetics.** "In a randomized experiment in New York
   City public housing, adding street lights reduced night-time outdoor serious crime by at least
   36%." [4]

Key message: small defects are under-reported, and reports vanish without feedback. The people
most affected (older people, parents with prams, wheelchair users) carry the cost.

**Solution (about 30 s).** "CityFix: report a problem in two minutes without an account, get a
tracking code, and follow every report in public until it is fixed. Neighbours can say 'Me too',
so the city sees what affects the most people. And because accessibility is our topic, the app
itself is built to be accessible."

Name the stack in one sentence: React, Tailwind and React Router in the browser; Node.js and
Express on the server; data in a JSON file; Leaflet with OpenStreetMap for the map; 55 automated
API tests.

**Hand-over:** open the home page (http://localhost:5180). Point at the three live numbers in
"Sarajevo so far": **18 problems reported, 4 being fixed now, 33% already resolved.** Scroll a
little: the "Reports across Sarajevo" map right below shows 15 pins (3 seeded reports have none).
"B will show you what a resident does."

---

## Part 2: Speaker B, the citizen side (1:40 to 4:30)

### Step 1: Report an accessibility issue (about 100 s)
1. Click **Report a problem** (header or hero).
2. Quick accessibility moment: press **Send report** with the empty form. Point out the red
   error summary at the top that received focus and lists every problem; each item is a link to
   the field. "A screen reader reads this immediately."
3. Fill in (prepare the text in advance; paste if typing is slow):
   - Category: **Accessibility** (radio card)
   - Short title: `Ramp at Skenderija blocked by e-scooters`
   - What is the problem?: `Every morning rental e-scooters are parked across the wheelchair ramp at the Skenderija entrance. Wheelchair users cannot get in.`
   - District: **Centar** (dropdown)
   - Address: `Skenderija, main entrance ramp`
   - **Nearby moment (about 15 s):** under the address, point at the map ("Pin on the map
     (optional)"). First click near the **Marijin Dvor tram stop**. After a short pause the panel
     **"Already reported near this spot"** appears with the existing ramp report ("Missing curb
     ramp at Marijin Dvor crossing", status and distance). Say: "Before Amra files a duplicate,
     she can say *Me too* on the report that exists." **Do not click Me too here** (the counts
     in Step 4 would change); just point at the button and the View link, and say she could
     still send her own report.
   - **Map moment:** now click the map near Skenderija (the panel goes away if nothing is
     reported close to it): a rose-coloured pin appears and the text below says "Pin placed at
     latitude ..., longitude ...". Say: "The pin is optional. Someone using a keyboard can move
     the map with the arrow keys and press *Place pin at map centre*, and district plus address
     are always enough." Do not scroll-zoom the map (it is off on purpose); use the +/- buttons.
   - Photo: choose the prepared photo (JPG/PNG/WebP under 3 MB, no faces or number plates); show
     the preview.
   - Your name: leave empty (reports as Anonymous) or type a first name.
4. Click **Send report**.

### Step 2: Tracking code (about 15 s)
5. The success screen shows the tracking code on the ticket. Click **Copy code** ("Copied to
   clipboard."). Say: "This code is all Amra needs. It is also saved under My reports in this
   browser." **Write the code down or keep it in the clipboard** for Speaker C.

### Step 3: Browse, filter and the map (about 35 s)
6. Click **Browse reports** in the header. 19 reports (18 seeded plus ours); the map sits above
   the list.
7. Category: **Accessibility** → 5 reports. Status: **Open** → 3 reports (ours and two seeded
   ones).
8. Point at the address bar: `?category=accessibility&status=open`. "Filters live in the URL, so
   you can bookmark or share a filtered list." Optional: sort by **Most supported**. (District **Centar**
   alone, with no other filter, shows 5 reports.)
9. **Map moment:** the map above the list now shows three markers, one per filtered report, with
   the text "Every report has a map pin."
   Point at the legend: colour is the status, the letter is the category (A = Accessibility), so it
   never depends on colour alone. Click our marker: the popup shows the title, the status and a
   "View details" link. Optional: **Clear filters** shows all 19 reports with the line "3 of 19
   reports have no map pin and are only in the list". Press Tab from the filters to show the
   **Skip map, go to the list** link: the list is the accessible alternative.
10. Optional: type `ramp` in Search and press **Apply search** → 3 reports with the two filters
    still on (4 with no filters, because the search also matches the resolved Vogošća health
    centre report).

### Step 4: Issue detail, upvote and comment (about 25 s)
11. In the list (the two filters are still on), open **Missing curb ramp at Marijin Dvor
    crossing** (Amra's story, district Centar, 27 "Me too").
12. Show the small map "On the map" with the pin at the tram stop, the status timeline (only
    "Reported" so far) and the facts (tracking code CF-JH3T28).
13. Click **Me too, this affects me** → count goes to **28**, button changes to "You said me
    too" and is disabled. "One vote per browser."
14. Add a comment, e.g. `I pass here every day with a pram, same problem.` → **Post comment** →
    "Comment posted." and the comment appears in the list.

**Hand-over:** "Now let's switch sides and see what the city does with these reports."

---

## Part 3: Speaker C, city side, accessibility and impact (4:30 to 7:00)

**Before the demo, C prepares two small photos** (JPG/PNG/WebP, under 3 MB): the report photo from Step 1
(the blocked ramp, "before") and an **after photo** (the cleared ramp) in the same folder.

### Step 5: Admin resolves it with an after photo (about 50 s)
15. Scroll to the footer and click **City staff sign-in** (or open `/admin`).
16. Enter the admin token from `server/.env` (with the default example file it is `change-me`)
    and click **Sign in**. Mention: "The token is kept only for this browser tab
    (sessionStorage)."
17. Our new report is the first row (newest first). Set **New status** to **Resolved**: an
    optional **After photo** file input appears. Choose the prepared after photo, note
    `Scooter parking moved away from the ramp`, click **Save**. The green confirmation is
    announced to screen readers.
18. Open the report (the title links to its detail page). The photos now sit side by side,
    labelled **Before** and **After**, with the timeline below. "Residents see proof, not just a
    status word."

### Step 6: Track page shows the update (about 15 s)
19. Click **Track** in the header. Paste the tracking code (lower case also works) and click
    **Find report**.
20. The timeline shows **Reported**, then **Resolved: Scooter parking moved away from the
    ramp**. Point at "My reports" on the right: the report is listed there too.

### Step 7: Dashboard (about 15 s)
21. Click **Dashboard**: 19 problems reported, resolution rate **37%** (7 of 19 resolved),
    **4** being fixed now. Bars per status and per category, and "Districts with the most
    reports": **Centar 5** (which now includes our new report), Stari Grad 4, Novo Sarajevo 3,
    Novi Grad 3 and Ilidža 2. "No chart library: plain divs and Tailwind, and every number is also
    written as text."

### Step 8: Accessibility moment (about 35 s)
22. Click in the browser address bar, then use **only the keyboard**:
    - Press **Tab** once: the **Skip to content** link appears. Press Enter.
    - Tab through the page: every element has a clear focus ring.
    - Open a page with Enter: focus moves to the start of the new content and the tab title
      changes, just like a normal page load.
23. Point at any status badge: "Status is never shown by colour alone; there is always an icon and
    a word."
24. **Display settings (about 10 s):** in the header click **Larger text**, then **High
    contrast**. Text grows, colours switch to black on white with underlined links, and both
    buttons show a tick and are announced as pressed. "Saved in this browser, no account needed."
    Switch both off again.
25. Optional, if rehearsed: turn on VoiceOver (macOS: Cmd + F5) or NVDA on the report form and
    let it read a field with its hint and error. Turn it off right after.

### Step 9: Social impact (about 20 s)
- Lower barrier to participation: no account, two minutes, anonymous allowed.
- Transparency and accountability: every status change is public with a note and a date.
- Collective voice: "Me too" turns many individual complaints into a visible priority.
- Inclusion: accessibility barriers are a first-class category, and the tool itself works with a
  keyboard and a screen reader.

### Step 10: Honest limits and future work (about 10 s)
- Today: JSON file storage, upvote limit only in the browser, one shared admin token, the map
  needs internet and the pin is placed by hand.
- Next: "use my location" and address search, accounts and notifications, server-side vote and spam
  protection, a real database, multiple languages.

**Close:** "CityFix: a cleaner, safer and more accessible city, one report at a time. Thank you;
we are happy to take questions."

---

## Demo safety checklist

**The day before**
- [ ] Rehearse the full script twice with a stopwatch; each speaker knows the hand-over lines.
- [ ] Record a backup screen video of the full click path, and take screenshots of each step
      (home, report form with pin, success ticket, filtered list, home map, Browse map, detail with map and timeline, nearby panel, admin row with after photo, before/after detail, track result,
      dashboard). Keep them on the presenting laptop, not only in the cloud.
- [ ] **Map tiles need internet. Have the list and screenshots as backup:** screenshot the
      home map, the report-page map with a pin, the Browse map (filtered and unfiltered) and the detail
      map. If the tiles do not load, the map area is grey; say so, use the list below the map and
      continue with screenshots for the map moments.
- [ ] Prepare the demo photo file (JPG/PNG/WebP, under 3 MB, no faces or number plates) in an
      easy-to-find folder, and the report text in a note for pasting.
- [ ] **Prepare the after photo** (a second small image of the cleared ramp, same rules) next to
      the first one, and name the files `before.jpg` and `after.jpg` so they cannot be mixed up.
- [ ] Re-open every source link once (especially [5] UNDP and [7] EEA) and check the numbers on your slides match them.

**30 minutes before**
- [ ] `node -v` shows 22 or newer.
- [ ] `server/.env` exists (copy from `server/.env.example`) and you know the `ADMIN_TOKEN`.
- [ ] Ports 4000 and 5180 are free: `lsof -i :4000 -i :5180` prints nothing. Quit other dev
      servers.
- [ ] `npm run lint` and `npm test` pass (55 tests).
- [ ] **Reseed:** `npm run seed` so the numbers match this script (18 reports, 33%, 27 "Me too").
- [ ] **Clear browser storage** for http://localhost:5180, or use a fresh private window:
      reseeding does not clear the browser, so a rehearsal vote (`cityfix.upvoted`), old "My
      reports" (`cityfix.myReports`), the display settings (`cityfix.display`, otherwise high
      contrast or larger text may still be on) and a saved admin token would otherwise still be there.
      (DevTools → Application → Storage → Clear site data.)
- [ ] `npm run dev`, then open http://localhost:5180 and check the home page shows 18 / 4 / 33%, and that the home and Browse maps show map tiles.
- [ ] Browser zoom set so the back row can read it (about 125 to 150%); close unrelated tabs,
      turn off notifications and do-not-disturb on.

**Offline**
- [ ] The app itself needs no internet (fonts fall back to the system font, no external scripts),
      **but the map tiles come from OpenStreetMap and need internet**. Test once with Wi-Fi off:
      everything works except the grey map area. Test once with Wi-Fi on and check the tiles load
      on the venue network. Use `localhost`, not a network IP, so the clipboard copy
      button works (it needs a secure context; localhost counts as one).

**If something breaks during the demo**
- Server error or blank data: stop with Ctrl+C, run `npm run seed`, then `npm run dev` again
  (about 10 seconds).
- "Me too" button already disabled: storage was not cleared; say "this browser already voted" and
  move on, or show it in a private window.
- Admin sign-in rejected: check the token in `server/.env`; restart the server if `.env` was
  edited while it was running.
- Anything else: switch to the backup video or screenshots and keep talking.

## Sources

1. World Health Organization, *Disability* fact sheet (7 March 2023):
   <https://www.who.int/news-room/fact-sheets/detail/disability-and-health>
2. Sjoberg, F. M., Mellon, J. & Peixoto, T. (2017). "The Effect of Bureaucratic Responsiveness on
   Citizen Participation." *Public Administration Review*, 77(3), 340–351. Abstract:
   <https://research.manchester.ac.uk/en/publications/the-effect-of-bureaucratic-responsiveness-on-citizen-participatio/>
   (An earlier World Bank working-paper version reports 54%; quote the published 57%.)
3. New York Post analysis of NYC 311 data, March 2026, as republished:
   <https://www.aol.com/articles/nyc-pothole-reports-shattering-records-221422081.html>
   Official background: NYC 311 data on NYC Open Data (<https://opendata.cityofnewyork.us>).
4. Chalfin, A., Hansen, B., Lerner, J. & Parker, L. (2022). "Reducing Crime Through Environmental
   Design: Evidence from a Randomized Experiment of Street Lighting in New York City." *Journal of
   Quantitative Criminology*, 38(1), 127–157. Working paper: <https://www.nber.org/papers/w25798>
5. UNDP Bosnia and Herzegovina, "Providing better conditions for people with disabilities":
   <https://www.undp.org/bosnia-herzegovina/stories/providing-better-conditions-people-disabilities>
   (The page blocks automated reading; the 60,000 figure and the "since 2019, mainly ramps" point
   were seen in search results only. Open the page in a browser and confirm before the talk.)
6. Sarajevo Canton population, 2013 census (413,593): Institute for Development Planning of
   Sarajevo Canton, demographic analysis by municipality:
   <https://zpr.ks.gov.ba/sites/zpr.ks.gov.ba/files/2024-11/demografska_analiza_ks_po_opcinama_13-23.pdf>
7. European Environment Agency, *Municipal waste management — Bosnia and Herzegovina*:
   <https://www.eea.europa.eu/themes/waste/waste-management/municipal-waste-management-country/bosnia-and-herzegovina-municipal-waste>
   (Other sources give 1,000–2,300; the exact number is disputed. Say "more than a thousand".)
8. Paragraf.ba news, 3 September 2026, on the Sarajevo Canton inspection administration's planned
   digital complaints centre: <https://www.paragraf.ba/dnevne-vijesti/03092026/03092026-vijest5.html>
