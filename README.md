# Waypoint

A Next.js dashboard for a single medical admissions counselor. The demo uses 36 fictional records. No sign-in, external calendar or messaging service is connected.

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For production preview run `npm run build` followed by `npm start`. If a parent directory shadows Node with a broken Bun shim on Windows, launch directly from PowerShell with `node node_modules/next/dist/bin/next dev --webpack`.

Run `npm run check` for TypeScript and `node --test dashboard.test.mjs` for priority and date tests.

## Try the review

1. Filter by urgency, or use Ctrl+K to search for a student. Select a row to see tasks, the next deadline and booked sessions.
2. Start a weekly review. Add a task or schedule a session, then choose Reviewed and next. Save and exit leaves the current student unreviewed.
3. Reload and resume. Review always covers the full roster regardless of list filters. Progress starts over each Monday in the browser’s local calendar.
4. Open Tasks to distinguish counselor work from student work. Select tasks with the checkboxes to complete or reopen a batch. Use the row action for a single task. Undo reverses the last change for 5.5 seconds.

## Demo assumptions

- Deadlines in the next three calendar days including today are urgent. Otherwise an open task due within three days or overdue warrants follow-up. Other cases are on track. These are illustrative defaults. Completing a task leaves an upcoming deadline visible.
- Dates are anchored to first visit. Times use the browser’s local time. The agenda includes the full day. Booking rejects matching start times but does not model durations.
- The browser stores demo changes under rounds.dashboard.v1. A new browser profile starts fresh. There is no server database or multi-user synchronization. Use fictional data only.
- This first iteration covers the dashboard. Essay editing, AMCAS coaching, application review and full calendar management are outside its scope.
