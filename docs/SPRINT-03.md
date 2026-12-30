# Sprint 03 — Frontend Authentication and Workspaces

## Goal
Connect the React frontend to the Sprint 02 FastAPI authentication and workspace endpoints.

## Included
- Sign-in and account creation screens.
- Signup followed by login using the existing API.
- Bearer-token requests to the current-user and workspace endpoints.
- Account overview with real workspace list.
- Create workspace form for general business, dental clinic, retail shop, and service business.
- Sign-out and expired-session handling.
- Configurable frontend API URL through `VITE_API_BASE_URL`.

## Local run
1. Start the backend using the Sprint 02 instructions in `docs/SPRINT-02.md`.
2. From `frontend`, install dependencies with `npm install`.
3. Optional: create `.env.local` containing `VITE_API_BASE_URL=http://127.0.0.1:8000`.
4. Start the frontend with `npm run dev` and open `http://localhost:5173`.

## Important
- The browser stores the short-lived access token in localStorage for this initial development flow. This is a practical development baseline, not the final hardened production session design.
- The backend's default JWT secret and SQLite database are for local development only.
- No password reset, refresh-token rotation, email verification, or production deployment configuration is included.
- Workspace authorization is enforced by the backend API; the frontend does not treat a business ID as proof of access.

## Acceptance checklist
- [ ] User can create an account.
- [ ] User can sign in and load their profile.
- [ ] User can view their own workspaces.
- [ ] User can create a workspace and see it appear.
- [ ] User can sign out.
- [ ] Frontend build and backend CI tests pass.
