# Waypoint

A Next.js dashboard for a single medical admissions counselor. The demo uses 36 fictional records. No sign-in, external calendar or messaging service is connected.

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For production preview run `npm run build` followed by `npm start`. If a parent directory shadows Node with a broken Bun shim on Windows, launch directly from PowerShell with `node node_modules/next/dist/bin/next dev --webpack`.

Run `npm run check` for TypeScript and `node --test dashboard.test.mjs` for priority and date tests.

## Try the review

1. Filter by urgency, or use Ctrl+K to search for a student. Select a row to see tasks, the next deadline and booked sessions.
2. Open More student actions (the three dots beside Filter) and choose Start weekly review. Add a task or schedule a session, then choose Reviewed and next. Save and exit leaves the current student unreviewed.
3. Reload and resume. Review always covers the full roster regardless of list filters. Progress starts over each Monday in the browser’s local calendar.
4. Open Tasks to distinguish counselor work from student work. Select tasks with the checkboxes to complete or reopen a batch. Use the row action for a single task. Undo reverses the last change for 5.5 seconds.

## Demo and verification

- Follow-ups counts students once per list. Overdue includes either owner's unfinished tasks before today. Awaiting review includes open counselor work marked for review. To add one, choose Me / Awaiting review in the task form. The demo does not upload or verify documents.
- Fresh data has 5 overdue and 8 awaiting review. A one-time upgrade appends records without reopening completed tasks. Reset demo in the sidebar asks before replacing local edits, confirmed information and weekly progress.
- Search Lucas Walker for a missing school, Rohan Shah for a missing score, Ana Silva for missing degree intent, Ethan Lee for conflicting MCAT dates and Daniel Rivera for stale hours. Open the profile to confirm information.
- Urgent covers unresolved milestones through three days from today, including earlier dates. Follow up covers open reviews, missing information and tasks due through the same window. Other students are on track. A deadline can be resolved, reopened or rescheduled independently of tasks.
- Session times follow the browser clock. Durations default to 30 minutes. Sessions rejects past and overlapping bookings. History includes already started and cancelled sessions. Overview shows the whole day except cancellations.
- Run `node --test dashboard.test.mjs` for the data rules. For browser regression tests, install Playwright locally with `npm install --no-save --package-lock=false playwright` and use an installed Chrome browser. Start the app, set BASE_URL to its local address (defaults to http://127.0.0.1:3219), then run `node regression.cjs`. The test uses an isolated browser context and a simulated date.
- This is a single-counselor prototype. Changes use localStorage under rounds.dashboard.v1. Use fictional data only. There is no external calendar, document editor or messaging backend.
Run `node mobile-regression.cjs` with the same browser setup to check mobile sheet gestures, snap-back, nested pickers and reduced motion.
