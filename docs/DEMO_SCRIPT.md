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
Express on the server; data in JSON files; Leaflet with OpenStreetMap for the map; more than 80
automated API tests.

**Hand-over:** open the home page (http://localhost:5180). Point at the "Live reports across the
city" map next to the headline: 15 pins (3 seeded reports have none). Scroll down to the dark band
of live numbers: **18 problems reported by residents, 4 being fixed right now, 33% already fixed.**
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
   clipboard."). Say: "This code is all Amra needs. She did not need an account, and the report
   is also remembered in this browser." **Write the code down or keep it in the clipboard** for Speaker C.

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

**Before the demo, C prepares an after photo** (JPG/PNG/WebP, under 3 MB): a picture of a lowered
curb or a finished ramp, named `after.jpg`, in the same folder as the report photo. C also has the
demo account emails and passwords from **README → Demo accounts** in a note (do not show the note
on the projector).

### Step 5: Sign in as city staff (about 20 s)
15. Scroll to the footer and click **City staff sign-in**. The sign-in page opens on the **City
    staff** tab ("City staff sign-in").
16. Sign in as **Amra Hodžić** (staff, Centar municipality; email and password from the README).
    You land on the staff portal at `/staff`: "Good morning/afternoon, Amra", the "City staff"
    pill and "Centar municipality" in the top bar, and the sidebar Overview · Report queue ·
    Districts · Open data. Say: "Every staff member has their own account. Passwords are stored
    only as scrypt hashes, and residents can never open this portal: the server answers 403."

### Step 6: Needs action table (about 40 s)
17. Scroll to **Needs action**: unresolved reports, oldest first. Point at the rows waiting 14
    days or more, marked overdue in red with an icon and the word, not colour alone.
18. Find **Missing curb ramp at Marijin Dvor crossing** (CF-JH3T28, Amra's story from Part 1) and
    click **Start work**. The message "… is now In progress." is announced and the numbers at the
    top reload.
19. In the same row click **Mark fixed**: focus jumps to the optional **after photo** field.
    Choose `after.jpg` and click **Save as fixed**. The row leaves the table and the message says
    it is now Resolved.
    (Our new Skenderija report is the newest, so it is not in the top 10 here; type its code into
    the search box in the top bar to find it in the **Report queue**, where staff can also add a
    note or delete spam. Optional, only if time allows.)

### Step 7: The public sees who fixed it (about 15 s)
20. Click the report title in the row (or open it from Browse). The detail page shows the photo
    **"After the fix"**, and the timeline: **Reported**, then **In progress … by Amra Hodžić**,
    then **Resolved … by Amra Hodžić**. Say: "The name comes from the server's session, not from
    the browser, so nobody can fake it. Residents see proof and a responsible person, not just a
    status word."

### Step 8: A resident's view (about 30 s)
21. Click **Sign out** in the staff top bar (you are back on the public home page). Click **Sign
    in** in the header, keep the **Resident** tab, and sign in as **Emir** (password from the README).
22. Emir lands on **My reports**. Under "Saved on your account": the Marijin Dvor curb ramp, now
    **Resolved**, and his other report from Vogošća. Say: "Emir reported the ramp; he sees it fixed
    on any device."
23. Point at the right column "Sent from this browser": our Skenderija report from Part 2 is there,
    sent **without an account**. Say: "Reporting never needs an account. The tracking code is
    enough; an account only keeps your reports in one place." Optional: click **Track my report**,
    paste the Skenderija code (lower case also works) and show its timeline.

### Step 9: City status, dashboard and open data (about 25 s)
24. Click **City status** in the header. Headline: **"4 of 6 districts need attention"**. "A
    district needs attention when a report has waited two weeks or more. Each state has an icon and
    a word." Below: "Recently resolved" (our ramp is at the top) and "Newly reported".
25. Click **Dashboard**: **19** problems reported, resolution rate **37%** (7 of 19 resolved),
    **4** being fixed now, a "Resolved within 7 days of being reported" meter and the "Median time
    to fix". "Districts with the most reports": **Centar 5** (with our new report), Stari Grad 4,
    Novi Grad 3, Novo Sarajevo 3 and Ilidža 2. "No chart library: plain divs and Tailwind, and every
    number is also written as text."
26. Scroll to **Open data** and click **Download all reports (CSV, spreadsheet)**. Say: "Anyone can
    check our numbers. Reporter names and comments are never in the file, and the CSV is protected
    against spreadsheet formula tricks." (Staff have the same downloads under **Open data** in their
    sidebar.)

### Step 10: Accessibility moment (about 20 s)
27. Click in the browser address bar, then use **only the keyboard**:
    - Press **Tab** once: the **Skip to content** link appears. Press Enter.
    - Tab through the page: every element has a clear focus ring.
    - Open a page with Enter: focus moves to the start of the new content and the tab title
      changes, just like a normal page load.
28. **Display settings (about 10 s):** in the header click **Larger text**, then **High
    contrast**. Text grows, colours switch to black on white with underlined links, and both
    buttons show a tick and are announced as pressed. "Saved in this browser, no account needed,
    and it works in the staff portal too." Switch both off again.
29. Optional, if rehearsed: turn on VoiceOver (macOS: Cmd + F5) or NVDA on the report form and
    let it read a field with its hint and error. Turn it off right after.

### Step 11: Social impact (about 15 s)
- Lower barrier to participation: no account, two minutes, anonymous allowed.
- Transparency and accountability: every status change is public with a note, a date and the
  staff member's name; the city status page and open data show how the city is doing.
- Collective voice: "Me too" turns many individual complaints into a visible priority.
- Inclusion: accessibility barriers are a first-class category, and the tool itself works with a
  keyboard and a screen reader.

### Step 12: Honest limits and future work (about 10 s)
- Today: JSON file storage, upvote limit only in the browser, sign-in sessions kept in server
  memory (a restart signs everyone out), no password reset, the map needs internet and the pin is
  placed by hand.
- Next: "use my location" and address search, notifications and password reset, sessions in a
  database, server-side vote and spam protection, a real database, multiple languages.

**Close:** "CityFix: a cleaner, safer and more accessible city, one report at a time. Thank you;
we are happy to take questions."

---

## Demo safety checklist

**The day before**
- [ ] Rehearse the full script twice with a stopwatch; each speaker knows the hand-over lines.
- [ ] Record a backup screen video of the full click path, and take screenshots of each step
      (home, report form with pin, success ticket, filtered list, home map, Browse map, detail with
      map and timeline, nearby panel, staff overview with the Needs action table, detail with
      "After the fix" and "by Amra Hodžić", Emir's My reports, city status, dashboard with the open
      data box). Keep them on the presenting laptop, not only in the cloud.
- [ ] **Map tiles need internet. Have the list and screenshots as backup:** screenshot the
      home map, the report-page map with a pin, the Browse map (filtered and unfiltered) and the detail
      map. If the tiles do not load, the map area is grey; say so, use the list below the map and
      continue with screenshots for the map moments.
- [ ] Prepare the demo photo file (JPG/PNG/WebP, under 3 MB, no faces or number plates) in an
      easy-to-find folder, and the report text in a note for pasting.
- [ ] **Prepare the after photo** (a second small image of a finished curb ramp, same rules) next
      to the first one, and name the files `before.jpg` and `after.jpg` so they cannot be mixed up.
- [ ] Copy the staff (Amra) and resident (Emir) sign-in details from **README → Demo accounts**
      into a private note. Do not put the passwords on a slide.
- [ ] Re-open every source link once (especially [5] UNDP and [7] EEA) and check the numbers on your slides match them.

**30 minutes before**
- [ ] `node -v` shows 22 or newer.
- [ ] Ports 4000 and 5180 are free: `lsof -i :4000 -i :5180` prints nothing. Quit other dev
      servers.
- [ ] `npm run lint` and `npm test` pass.
- [ ] **Reseed:** `npm run seed` so the numbers match this script (18 reports, 33%, 27 "Me too",
      4 of 6 districts need attention). It also resets the demo accounts and removes accounts
      registered during rehearsal.
- [ ] **Clear browser storage** for http://localhost:5180, or use a fresh private window:
      reseeding does not clear the browser, so a rehearsal vote (`cityfix.upvoted`), old "Sent from
      this browser" reports (`cityfix.myReports`), the display settings (`cityfix.display`,
      otherwise high contrast or larger text may still be on) and a saved sign-in
      (`cityfix.session`) would otherwise still be there.
      (DevTools → Application → Storage → Clear site data.)
- [ ] `npm run dev`, then open http://localhost:5180 and check the home page shows 18 / 4 / 33%,
      and that the home and Browse maps show map tiles.
- [ ] **A server restart signs everyone out** (sessions live in server memory). That is expected:
      if you restart the server, or `node --watch` restarts it after a file change, just sign in
      again. Do not edit server files during the demo.
- [ ] Browser zoom set so the back row can read it (about 125 to 150%); close unrelated tabs,
      turn off notifications and do-not-disturb on.

**Offline**
- [ ] The app itself needs no internet (system fonts, no external scripts),
      **but the map tiles come from OpenStreetMap and need internet**. Test once with Wi-Fi off:
      everything works except the grey map area. Test once with Wi-Fi on and check the tiles load
      on the venue network. Use `localhost`, not a network IP, so the clipboard copy
      button works (it needs a secure context; localhost counts as one).

**If something breaks during the demo**
- Server error or blank data: stop with Ctrl+C, run `npm run seed`, then `npm run dev` again
  (about 10 seconds). Everyone is signed out after this; sign in again.
- "Me too" button already disabled: storage was not cleared; say "this browser already voted" and
  move on, or show it in a private window.
- Sign-in rejected ("Wrong email or password"): check the email and password against README →
  Demo accounts (the password is case-sensitive). If you were signed in and suddenly see the
  sign-in page, the server restarted: sign in again.
- Staff portal shows "City staff only": you are signed in as Emir (a resident). Sign out and sign
  in as Amra.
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
