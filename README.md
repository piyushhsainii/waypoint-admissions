# Waypoint

Waypoint is a workspace for medical school admissions counselors. It brings applicant priorities, follow-ups, deadlines, and advising sessions into one dashboard so counselors can see who needs attention and decide what to do next.

[Open the live demo](https://waypoint-admissions-9cfdc3b.vercel.app)

## What you can do

- **Review the caseload.** Filter students by Urgent, Follow up, or On track, then open a student's details to see their next action.
- **Manage tasks and deadlines.** See overdue work and items awaiting counselor review. Complete or reopen tasks individually or in bulk.
- **Schedule advising sessions.** Create, reschedule, or cancel sessions. Waypoint blocks past start times and overlapping bookings.
- **Correct incomplete records.** Flag and confirm missing or conflicting details, such as a student's school or MCAT date.

## Screenshots

| Desktop overview | Desktop dark mode |
| --- | --- |
| ![Light desktop dashboard with the applicant roster, schedule, and deadlines](public/screenshots/desktop-light.png) | ![Desktop dashboard in dark mode](public/screenshots/desktop-dark.png) |

| Mobile roster | Mobile schedule |
| --- | --- |
| <img src="public/screenshots/mobile-roster.png" width="280" alt="Mobile applicant roster with priority filters"> | <img src="public/screenshots/mobile-schedule.png" width="280" alt="Mobile schedule with advising sessions and open deadlines"> |

## Tech stack

| Technology | Role |
| --- | --- |
| Next.js 16 and React 19 | App Router and interactive dashboard |
| TypeScript | Student, task, deadline, and session models |
| CSS, Inter, and Lucide | Responsive layouts, light and dark themes, typography, and icons |
| Browser `localStorage` | Saves demo changes in the current browser |
| Node.js tests and Playwright | Business rules and desktop and mobile browser regression tests |
| Vercel | Hosting |

Waypoint is a single-counselor demo with 36 fictional applicants. Use fictional data when trying it.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Run checks

```sh
npm run check
node --test dashboard.test.mjs
```

The desktop and mobile browser suites are in `regression.cjs` and `mobile-regression.cjs`. They require Playwright, Chrome, and a running app. Set `BASE_URL` to the app URL, then run each suite with Node.
