# Learning Pod

**A calm, collaborative space for focused learning.** Students find small study groups ("pods"), meet in scheduled sessions, share resources and keep each other consistent.

This repository is the web app (React 18 + Vite). The API lives in [learning-pod-backend](https://github.com/VAISHALI-NILE/learning-pod-backend).

## What students can do

- **Sign up, sign in, reset a forgotten password**, and set up a profile (interests, academic level, school, bio, photo) with privacy controls.
- **Dashboard**: their pods, upcoming sessions, pod invitations, requests waiting for review, personal study goals, suggested pods and recent activity. Everything shown comes from real data, with friendly empty states for new students.
- **Discover pods**: search, subject and topic filters, "open to join" filter, sorting and pagination; each card shows subject, topics, schedule, owner, capacity and the viewer's membership status.
- **Start a pod** with goals, topics, schedule, capacity, public/private visibility and open or approval-based joining, with a live preview.
- **Pod pages**: overview, sessions, discussion (with owner announcements), shared resources (links and files in folders), members, and a manage area for owners (join requests, invite link, moderation reports, settings, delete).
- **Membership**: join open pods, request to join approval pods (with a note), withdraw, leave, join private pods with an invite link or code, accept owner invitations.
- **Study sessions**: schedule, edit, reschedule, cancel, RSVP and check in with a note. Times are stored in UTC and shown in each student's own time zone.
- **Students directory and profiles**: find students by name or interest (only those who opt in) and invite them to your pods.
- **Notifications** for requests, approvals, invites, new or changed sessions and announcements.

There is no built-in video calling. A session's "Where" field accepts a room or any meeting link.

## Getting started

```bash
cp .env.example .env          # VITE_API_URL=http://localhost:8000
npm install
npm run dev                   # http://localhost:5173
```

Run the API alongside it (see the backend README). The API's `CORS_ORIGINS` must include the frontend origin.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Unit and component tests (Vitest + Testing Library) |
| `npm run e2e` | Playwright end-to-end tests (starts the real API and database, see below) |

### End-to-end tests

The E2E suite drives the real UI against the real API and database; nothing is mocked. It expects the backend checked out next to this repo (or `BACKEND_DIR=/path/to/backend`). Without `DATABASE_URL` the API uses an in-memory PGlite database (the Postgres engine, no server needed); set `DATABASE_URL=postgres://...` to use a real PostgreSQL server.

```bash
npx playwright install chromium
npm run e2e
```

Journeys covered: sign up and onboarding, validation and auth errors, sign out and protected routes, creating a pod, scheduling a session, posting an announcement, sharing link and file resources (including download), discovery with search and filters, requesting to join and owner approval, time-zone display across two viewers, private pods and invite links, owner invitations from a profile, and a mobile pass that checks the bottom navigation and horizontal overflow on key pages. `e2e/screenshots.spec.js` captures every major page at desktop and mobile sizes.

CI (`.github/workflows/ci.yml`) runs lint, unit tests and the build, then the E2E suite with a PostgreSQL service container and the backend branch of the same name. Screenshots are uploaded as a build artifact.

## Architecture

```
src/
  main.jsx, App.jsx        providers, routes (pages are code-split with React.lazy)
  lib/                     api client, auth context, date/time formatting, hooks, constants
  components/ui/           design-system primitives (Button, fields, Dialog, Tabs, Toast, TagInput, Peas…)
  components/layout/       app shell (sidebar, top bar, mobile bottom nav) and route guards
  components/pods/         PodCard, PodForm, MembershipActions, Sessions, Discussion, Resources, Manage
  pages/                   one file per screen
  styles/                  tokens.css, base.css, components.css, layout.css, pages.css
e2e/                       Playwright specs
```

- **Data**: TanStack Query for fetching, caching, loading and error states; mutations invalidate the queries they affect.
- **Auth**: a bearer token in `localStorage` (`lp_token`). Expired or revoked tokens are cleared automatically and the user is sent to sign in, returning to the page they wanted afterwards.
- **Files**: resource downloads use an authenticated `fetch`, so files are never public URLs.

## Design system

| Token | Value | Use |
| --- | --- | --- |
| Background | `#F7F8F5` | App background |
| Surface 2 | `#EEF0EA` | Panels, chips |
| Border | `#E3E6E0` | Cards, dividers |
| Text | `#20252B` | Primary text |
| Muted | `#737B84` | Secondary text |
| Accent | `#635BDB` | Primary actions, focus |
| Green | `#8CCFAD` | The "peas", success |

Typography: **Manrope** for headings and **Inter** for body text, both self-hosted through Fontsource (no third-party font requests).

The visual signature is the pea pod: the logo is a pod holding study mates, and every pod card shows its members as a row of peas filling toward the pod's capacity. The design avoids heavy gradients, glassmorphism and stock imagery, and uses subtle motion that respects `prefers-reduced-motion`.

Accessibility: semantic landmarks and a skip link; every input has a visible label, hint and error message wired with `aria-describedby`; dialogs trap focus and close on Escape; tabs support arrow keys; toasts use live regions; colour contrast meets WCAG AA for text.

## Deployment

The app is a static single-page app.

- Build: `npm run build`, output `dist/`
- Environment: `VITE_API_URL` is read at build time. `.env.production` points production builds (including Vercel previews) at `https://learning-pod-api.onrender.com`; a `VITE_API_URL` set in the host overrides it
- SPA routing: `vercel.json` (Vercel) and `public/_redirects` (Netlify) rewrite every path to `index.html`. On other static hosts, configure the same fallback.

Remember to add the deployed frontend origin to the API's `CORS_ORIGINS` and to set the API's `APP_URL` to it, so password reset links point to the right place.

See `docs/AUDIT.md` for the audit of the previous version and the decisions behind this rebuild.
