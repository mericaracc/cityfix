# CityFix Demo Script (about 7 minutes)

Three speakers: **A** (problem and solution), **B** (citizen demo), **C** (city side,
accessibility, impact). Times are targets; rehearse with a stopwatch at least twice.

The demo uses the seeded data (18 reports in the fictional city of Riverside) plus one report
created live. All names and numbers below come from `server/data/seed.json`.

---

## Part 1: Speaker A, problem and solution (0:00 to 1:45)

**Story (about 45 s).** Open with a relatable scene, for example:

> "Imagine Hannah. She uses a wheelchair, and every day the crossing on the east side of Market
> Square has a high curb and no ramp. She has to go into the road to cross. She doesn't know who
> to tell, and the last time someone reported something like this, nobody ever heard back. Most
> people walking past don't even notice the problem, because it doesn't affect them."

(This is the seeded report "Missing curb ramp at Market Square crossing", CF-JH3T28, reported by
Hannah Weiss, which we will show later.)

**Why it matters (about 30 s).** Pick two or three of these (sources checked December 2026; full
citations in the "Sources" section at the end of this file):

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
Express on the server; data in a JSON file; 30 automated API tests.

**Hand-over:** open the home page (http://localhost:5180). Point at the three live numbers in
"Riverside so far": **18 problems reported, 4 being fixed now, 33% already resolved.**
"B will show you what a resident does."

---

## Part 2: Speaker B, the citizen side (1:45 to 4:30)

### Step 1: Report an accessibility issue (about 70 s)
1. Click **Report a problem** (header or hero).
2. Quick accessibility moment: press **Send report** with the empty form. Point out the red
   error summary at the top that received focus and lists every problem; each item is a link to
   the field. "A screen reader reads this immediately."
3. Fill in (prepare the text in advance; paste if typing is slow):
   - Category: **Accessibility** (radio card)
   - Short title: `Ramp at the library blocked by e-scooters`
   - What is the problem?: `Every morning rental e-scooters are parked across the wheelchair ramp at the library entrance. Wheelchair users cannot get in.`
   - District: `University Quarter` (pick from the suggestions)
   - Address: `Library entrance, College Road`
   - Photo: choose the prepared photo (JPG/PNG/WebP under 3 MB, no faces or number plates); show
     the preview.
   - Your name: leave empty (reports as Anonymous) or type a first name.
4. Click **Send report**.

### Step 2: Tracking code (about 20 s)
5. The success screen shows the tracking code on the ticket. Click **Copy code** ("Copied to
   clipboard."). Say: "This code is all Hannah needs. It is also saved under My reports in this
   browser." **Write the code down or keep it in the clipboard** for Speaker C.

### Step 3: Browse and filter (about 40 s)
6. Click **Browse reports** in the header. 19 reports.
7. Category: **Accessibility** → 5 reports. Status: **Open** → 3 reports (including ours).
8. Point at the address bar: `?category=accessibility&status=open`. "Filters live in the URL, so
   you can bookmark or share a filtered list." Optional: Sort by **Most supported**.
9. Optional: type `ramp` in Search and press **Apply search** → 2 reports.

### Step 4: Issue detail, upvote and comment (about 35 s)
10. Open **Missing curb ramp at Market Square crossing** (Hannah's story, 27 "Me too").
11. Show the status timeline (only "Reported" so far) and the facts (tracking code CF-JH3T28).
12. Click **Me too, this affects me** → count goes to **28**, button changes to "You said me
    too" and is disabled. "One vote per browser."
13. Add a comment, e.g. `I pass here every day with a pram, same problem.` → **Post comment** →
    "Comment posted." and the comment appears in the list.

**Hand-over:** "Now let's switch sides and see what the city does with these reports."

---

## Part 3: Speaker C, city side, accessibility and impact (4:30 to 7:00)

### Step 5: Admin changes the status (about 40 s)
14. Scroll to the footer and click **City staff sign-in** (or open `/admin`).
15. Enter the admin token from `server/.env` (with the default example file it is `change-me`)
    and click **Sign in**. Mention: "The token is kept only for this browser tab
    (sessionStorage)."
16. Our new report is the first row (newest first). Set **New status** to **In progress**, note
    `Inspection booked for Monday`, click **Save**. The green confirmation is announced to screen
    readers.

### Step 6: Track page shows the update (about 25 s)
17. Click **Track** in the header. Paste the tracking code (lower case also works) and click
    **Find report**.
18. The timeline now shows **Reported**, then **In progress: Inspection booked for Monday**. Point
    at "My reports" on the right: the report is listed there too.

### Step 7: Dashboard (about 25 s)
19. Click **Dashboard**: 19 problems reported, resolution rate **32%** (6 of 19 resolved),
    **5** being fixed now. Bars per status and per category, top districts (Market Square, Old
    Town and University Quarter, which now includes our new report, lead with 4 each). "No chart library: plain divs and Tailwind, and every number is also
    written as text."

### Step 8: Accessibility moment (about 30 s)
20. Click in the browser address bar, then use **only the keyboard**:
    - Press **Tab** once: the **Skip to content** link appears. Press Enter.
    - Tab through the page: every element has a clear focus ring.
    - Open a page with Enter: focus moves to the start of the new content and the tab title
      changes, just like a normal page load.
21. Point at any status badge: "Status is never shown by colour alone; there is always an icon and
    a word."
22. Optional, if rehearsed: turn on VoiceOver (macOS: Cmd + F5) or NVDA on the report form and
    let it read a field with its hint and error. Turn it off right after.

### Step 9: Social impact (about 25 s)
- Lower barrier to participation: no account, two minutes, anonymous allowed.
- Transparency and accountability: every status change is public with a note and a date.
- Collective voice: "Me too" turns many individual complaints into a visible priority.
- Inclusion: accessibility barriers are a first-class category, and the tool itself works with a
  keyboard and a screen reader.

### Step 10: Honest limits and future work (about 15 s)
- Today: JSON file storage, upvote limit only in the browser, one shared admin token, no maps.
- Next: map view and geolocation, accounts and notifications, server-side vote and spam
  protection, a real database, multiple languages.

**Close:** "CityFix: a cleaner, safer and more accessible city, one report at a time. Thank you;
we are happy to take questions."

---

## Demo safety checklist

**The day before**
- [ ] Rehearse the full script twice with a stopwatch; each speaker knows the hand-over lines.
- [ ] Record a backup screen video of the full click path, and take screenshots of each step
      (home, success ticket, filtered list, detail with timeline, admin row, track result,
      dashboard). Keep them on the presenting laptop, not only in the cloud.
- [ ] Prepare the demo photo file (JPG/PNG/WebP, under 3 MB, no faces or number plates) in an
      easy-to-find folder, and the report text in a note for pasting.
- [ ] Re-open the four source links once and check the numbers on your slides match them.

**30 minutes before**
- [ ] `node -v` shows 22 or newer.
- [ ] `server/.env` exists (copy from `server/.env.example`) and you know the `ADMIN_TOKEN`.
- [ ] Ports 4000 and 5180 are free: `lsof -i :4000 -i :5180` prints nothing. Quit other dev
      servers.
- [ ] `npm test` passes (30 tests).
- [ ] **Reseed:** `npm run seed` so the numbers match this script (18 reports, 33%, 27 "Me too").
- [ ] **Clear browser storage** for http://localhost:5180, or use a fresh private window:
      reseeding does not clear the browser, so a rehearsal vote (`cityfix.upvoted`), old "My
      reports" (`cityfix.myReports`) and a saved admin token would otherwise still be there.
      (DevTools → Application → Storage → Clear site data.)
- [ ] `npm run dev`, then open http://localhost:5180 and check the home page shows 18 / 4 / 33%.
- [ ] Browser zoom set so the back row can read it (about 125 to 150%); close unrelated tabs,
      turn off notifications and do-not-disturb on.

**Offline**
- [ ] The app needs no internet: fonts fall back to the system font and there are no external
      scripts. Test once with Wi-Fi off. Use `localhost`, not a network IP, so the clipboard copy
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
