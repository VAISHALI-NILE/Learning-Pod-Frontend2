# Learning Pod: audit of the previous version and rebuild decisions

Audited on the default branches: `Learning-Pod-Frontend2@77e676c` (Vite app, "for deploying"), `learning-pod-backend@a83d540` and `Learning-pod-frontend@519297c` (older Create React App copy of the same UI, superseded by Frontend2 and left unchanged).

## 1. What worked

- Sign up and log in stored users with bcrypt-hashed passwords and issued a JWT.
- Creating a pod saved it to MongoDB with a random join code.
- Joining by code added the user to the pod.
- Listing public pods and "my pods" worked.
- The landing page rendered, and the whiteboard worked as a local, single-user canvas.

## 2. Partially working

- **Sign up**: the account was created, but the UI waited for a `status: "ok"` field the API never sent, so the user was never redirected or told it worked.
- **Join requests**: requests were saved, but approval pushed a bare user id into `pod.members` (wrong shape), corrupting the member list. The admin and user notification lists were merged together, so students saw an "Accept" button on their own requests.
- **Chat**: messages were saved over HTTP, but the Socket.IO server was never attached to the HTTP server, so "real-time" never worked, and errors were shown when a pod had no messages yet.
- **Resource upload**: depended on a Firebase service account file missing from the repo and sent every upload to Gemini to pick a folder.
- **Create pod**: the creator's role was read before it had loaded, so it was saved empty.

## 3. Broken

- Tasks and submissions called routes that didn't exist (`/tasks/pods/:id/check-admin/:user`, `/tasks/upload-files`); tasks were global rather than per pod; submission links expired on 1 March 2025.
- Pod details requested `apiGeneral.pods`, which was undefined.
- "Forgot password?" linked to the home page.
- The dashboard always said "Hello User!".
- The Explore page used `pod.id` (undefined) as React keys and showed `selectedPod.name` (undefined) in the dialog title.

## 4. Missing core functionality

Profiles and onboarding, password reset, a proper pod detail page, leaving a pod, member management, private pod handling, study session scheduling, time-zone handling, search and filters, pagination, notifications for most events, a student directory, loading, empty and error states, mobile navigation, tests, and documentation.

## 5. Security and privacy issues (all fixed in the rebuild)

| Severity | Issue |
| --- | --- |
| Critical | MongoDB Atlas username and password hardcoded in `src/config/mongoConn.js` |
| Critical | Google Gemini API key hardcoded in `src/utils/llmService.js` |
| Critical | JWT signed with the literal secret `"your_jwt_secret"` |
| Critical | **No endpoint checked authentication.** Anyone could create pods as any user, join any pod (including private ones) for any user, approve any join request, read any pod's chat and resources, and post messages as anyone, just by passing ids in the request body |
| High | Personal files (including a résumé) committed in `src/files/` |
| High | `GET /login/user/:id` returned any user's email to anyone |
| High | Private pods and their resources were readable by id |
| Medium | Open CORS (`*`), no rate limiting, no input validation, raw `console.log` of request data and env values (`console.log("process", process.env.PRIVATE_KEY)`) |
| Medium | Uploaded files trusted the client's MIME type; files stored by original name could overwrite each other |

**Action needed by the owner:** the leaked database password, Gemini key and JWT secret remain in git history. Rotate them (see the backend README).

## 6. Technical debt

- Two diverging copies of the frontend (CRA and Vite).
- The production API URL was hardcoded in about ten places.
- Mixed `axios`, `fetch` and a helper that silently swallowed errors; `alert()` used for feedback.
- MUI, emotion, react-icons, react-toastify and socket.io-client shipped for limited use (large bundle).
- `body-parser` imported but not declared as a dependency; no `start` script; a model file name containing a space (`messageSchema .js`).
- A 0.8 MB `dist.zip` build artifact committed to the repo.

## 7. UI/UX issues

- Generic styling with inconsistent fonts, colours and spacing; 40 px icon-only buttons without labels.
- The landing page advertised video calls that didn't exist.
- No responsive layout: the pod screen used a fixed 25/75 grid and the sidebar did not adapt to mobile.
- No loading, empty or error states; blocking `alert()` popups; inputs relied on placeholders instead of labels.

## 8. Deployment blockers found

- The backend could not start from a clean checkout without the uncommitted `serviceAccount.json`.
- No environment-based configuration; the frontend could not point at a different API.
- No SPA fallback config, so deep links would 404 on most static hosts.

## Rebuild decisions

- **Kept**: the Learning Pod concept, the React + Vite / Express stack, the invite-code concept, public/private pods, request-based joining, discussion and resource sharing, and the `src/app.js` entry point used by the host.
- **Replaced** chat with a pod discussion board (posts plus owner announcements, refreshed every 30 seconds). This needs no extra real-time infrastructure or cost; WebSocket-based chat can be added later if needed.
- **Replaced** MongoDB with PostgreSQL (free hosting on Neon), with a tested one-off import (`npm run import-legacy` in the backend) that carries over existing users (passwords keep working), pods, members, join requests, chat and links.
- **Replaced** Firebase Storage and Gemini auto-foldering with files stored in the database (with size limits) and user-chosen folders. This removes two paid or credentialed external dependencies. If storage needs grow, moving files to S3, R2 or similar is a contained change in `services/uploads.js` and `stored_files`.
- **Removed**: the tasks and submissions feature (broken and not tied to pods; replaced by pod goals, personal goals, sessions and check-ins), the single-user whiteboard (not collaborative and outside the core scope; it remains in git history), and the misleading "video call" claims.
- **Added**: profiles and onboarding, password reset, sessions with RSVP and check-in, notifications, a student directory with invitations, moderation reports, an activity log, goals, server-side permissions throughout, validation, rate limits, tests and CI.
- Legacy join requests, chat messages and embedded resources can be carried over with the non-destructive `npm run migrate` script in the backend.
