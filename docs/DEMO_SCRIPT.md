# CityFix live demo · 6 minutes 40 seconds

Follow one broken ramp from the first photo to the repair. Presenter A plays Amra and introduces the public pages. Presenter B plays Emir and then Lejla, the staff member. Use one laptop and one tab. Hand over the keyboard at the times below. One person can cover both parts.

## Before the audience arrives

- [ ] Install dependencies with `npm run install:all` if needed. Skip `npm run seed`. The demo creates its own database. Stop any previous demo server and check that ports 4001 and 5182 are free.
- [ ] Rehearse once and save a backup screen recording locally. Check that it plays without Wi-Fi.
- [ ] Put two matching photos in one easy-to-find folder. Name them `before.jpg` (broken ramp) and `after.jpg` (repaired ramp). Use real JPEG, PNG or WebP images under 3 MB each. Avoid faces, license plates and private details.
- [ ] Close other apps and extra tabs. Clear browser storage, including cookies, for the local demo site. Start at 100% zoom and check that Tab reaches links and buttons.
- [ ] Keep two terminals open in the project root. Run `npm run demo:backend` first and `npm run demo:frontend` second. Check [API health](http://127.0.0.1:4001/api/health) and [Vite forwarding](http://127.0.0.1:5182/api/health).
- [ ] To restore the presentation data after rehearsal, stop the demo backend and run `npm run demo:reset`. This replaces the data and removes uploaded photos. Restart with `npm run demo:backend`, then reload the frontend and sign in again.
- [ ] Open [City status](http://127.0.0.1:5182/status). Check for 16 total reports and 5 fixed. Leave this page visible. Keep the [demo accounts](../README.md#demo-accounts) and a pen handy. Use **Sign out** before each change of account.

All numbers below come from the course demo. They describe the sample data only. If you add context about Sarajevo itself, use a figure from [the source notes](SOURCES.md).

**If asked about the two terminals**, show both health checks and explain how they relate. “React runs through Vite on port 5182. Vite forwards API requests to Express on port 4001. Express checks the session and reads SQLite. We can restart either process separately.” See the [architecture guide](ARCHITECTURE.md).

## 0:00–0:35 · A opens City status

**Do** — Begin signed out at `/status`. Point to **How Sarajevo is doing**, the four totals and **Fixed in the last 30 days**. Scroll to **Reports by category** and **Reports by neighborhood**.

**Say** — “Imagine reaching a crossing and finding that the ramp is broken. How would you tell someone, and how would you know they’d repaired it? We’ll follow one example. Our sample starts with 16 reports. Seven are open, four are in progress and five are fixed. Two were fixed in the last 30 days. Remember those last two numbers.”

## 0:35–1:10 · A explores the map

**Do** — Click **Map**, then **Roads**. Switch to **Accessibility**. In **Recent reports**, find **Missing tactile tiles near the Eternal Flame** and click **Show on map**. Click **Accessibility** again to clear the filter.

**Say** — “The map and the list show the same reports. The numbers above the map still cover the whole city. Here’s a crossing in Centar. Someone has already reported missing tactile tiles. We’ll check that report before adding another problem nearby.”

## 1:10–2:25 · A reports the ramp as Amra

**Do** — Click **Report a problem**. Use **Sign in** inside the page so the app returns to the form. Enter `amra@example.com` and `Resident2026!`, then click **Sign in**.

1. Choose **Centar** under **Neighborhood**. Leave the pin there and click **Next**. Select **Accessibility**.
2. Pause at **Already reported nearby?** Point to the tactile tiles card and **Me too**. Leave it unpressed and click **Next**.
3. In **Title**, type `Broken ramp at the west crossing`.
4. In **Description**, type `The ramp edge has broken away. A wheelchair cannot roll down to the crossing.` Click **Next**.
5. Under **Photo (optional)**, choose `before.jpg`. Show the preview and check the summary. Click **Submit report** once.

**Say** — “Amra can place a pin by choosing a neighborhood. CityFix checks for unfinished reports in the same category within 150 metres. If this were the same damage, she could press Me too. That report is about tactile tiles. The broken ramp needs a separate repair, so we’ll describe what blocks the crossing and add a photo.”

## 2:25–2:50 · A saves the tracking code

**Do** — On **Report received**, click **Copy** next to the tracking code and write down the actual `CF-` code. Click **View your report**. Show **Open**, **Report received** in **Status history**, and the disabled **Your report** button. Click **Sign out**. Hand over to B.

**Say** — “This is our receipt. Anyone with the code can follow the repair. Amra can also find it under My reports. She can’t add support to her own report.”

## 2:50–3:30 · B adds support as Emir

**Do** — Click **Sign in**. Use `emir@example.com` and `Resident2026!`. Click **Track**, paste or type Amra’s code into **Tracking code**, and choose **Track report**. Confirm the title. Press **Me too** once and wait for **+1**. Click **Sign out**.

**Say** — “Emir uses the same crossing. He can add his voice to Amra’s report without making the crew sort through a second copy. The count went from zero to one. Another press would withdraw his support.”

## 3:30–4:50 · B moves the repair through the staff queue

**Do** — Click **Sign in** → **Staff portal**. On **Admin sign in**, use `admin@cityfix.ba` and `Admin2026!`. Point to **Reports by status** on the **Admin dashboard**. In **Photos to review**, match the ramp photo to the tracking code. Click **Approve** so the public can see it.

1. In **Report queue**, set **Category** to **Accessibility**, then click **Open**. Match the new title and code. Look for **+1 me too**. More popular reports may be above it.
2. Click **Update** on that row. Confirm **In progress** and the suggested public note **Crew assigned**. Click **Save**. Wait for the message with the code and “moved to In progress”.
3. The status filter returns to **All**. Find the same code again. Click **Update**, confirm **Fixed** and keep **Repaired — thank you for reporting**.
4. Choose `after.jpg` under **After photo**. Check the preview, click **Save** and wait for “moved to Fixed”. Click **Sign out**. Hand back to A.

**Say** — “Staff can filter the queue and see how many people supported each report. We’ll assign a crew and post the note Amra will read. Now imagine the crew has finished the work. We’ll mark the ramp fixed and attach a photo so residents can compare it with the original.”

## 4:50–5:30 · A checks the result as Amra

**Do** — Sign in from the navigation bar as Amra again. Under **My reports**, click **Broken ramp at the west crossing**. Show the code and **Fixed**. Show the **Before** and **After** photos side by side. Read the three entries in **All updates** from top to bottom.

**Say** — “Amra can see both pictures and the whole sequence. Report received. Crew assigned. Repaired — thank you for reporting. Each entry has a time. The public history shows what staff did without publishing their account details.”

## 5:30–5:55 · A compares City status

**Do** — Click **City status** to load fresh totals. Point to the changed figures and the **Centar** row.

| Sample count | Start | After the repair |
| --- | ---: | ---: |
| Total reports | 16 | 17 |
| Open | 7 | 7 |
| In progress | 4 | 4 |
| Fixed | 5 | 6 |
| Fixed in the last 30 days | 2 | 3 |
| Centar, fixed | 1 | 2 |

**Say** — “The city view now shows one more report and one more fix. Recent fixes went from two to three. Open and In progress are back where they started because we finished the new job.”

## 5:55–6:40 · A reports using only the keyboard

**Do** — Stay signed in as Amra. Put the mouse aside. Use **Ctrl+L** or **Command+L**, enter `http://127.0.0.1:5182/report` and press **Enter**. Press **Tab** to reveal **Skip to content**, then **Enter**. Increase browser zoom to **200%** with **Ctrl/Command** and **+**.

1. Tab past the map controls to **Neighborhood**. Use the arrow keys to choose **Grbavica** and confirm it. Point out the pin coordinates. Tab to **Next** and press **Enter**.
2. Tab to **Roads** and press **Space**. Tab to **Next** and press **Enter**.
3. Tab to **Title** and type `Loose drain cover`. In **Description**, type `The cover rocks when a bike rolls over it.` Tab to **Next** and press **Enter**.
4. Tab past the optional photo to **Submit report**, press **Enter** and show the new code. Restore zoom with **Ctrl/Command+0**.

**Say** — “I can skip navigation, read the form at double size and place a pin without dragging it. The focus outline shows where I am. Here’s a second tracking code, all by keyboard. A tool for reporting barriers should be usable by the people who encounter them.”

This last submission adds one more open report. Make the City status comparison **before** this step.

## Backup plan

- **Wi-Fi or map tiles fail** — Keep the local server running. Use **Recent reports** and the category filters. On the form, choose **Centar** from **Neighborhood**. Nearby suggestions use the local API. Tracking, photos, the queue and City status still work. Say “The street background is unavailable, so we’ll use the same reports in the list.”
- **Clipboard fails** — Type the code from your written copy. If you missed it, sign in as Amra and open the title under **My reports**.
- **No nearby suggestion** — Reselect **Centar** and **Accessibility**. Avoid moving the pin or using GPS. The seeded suggestion is `CF-V5TX7A`. Continue with the ramp if the check fails.
- **Submission response is lost** — Retry from the same review screen. The form reuses its request ID and returns the original code if the server already saved the report. If you left the form, check **My reports** before starting a new one.
- **Local server fails** — Switch to the saved recording at the matching timestamp. Continue the narration. Avoid reseeding mid-demo because it removes the new report.
