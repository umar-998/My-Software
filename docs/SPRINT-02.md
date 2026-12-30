# Sprint 02 — Identity, Database, and Workspaces

## Goal
Add the first persistent identity and workspace foundation to the FastAPI service.

## Included
- SQLAlchemy database session configured by `DATABASE_URL`.
- Alembic migration setup and initial users, businesses, and memberships migration.
- User signup with normalized email and Argon2 password hashing.
- Login with short-lived JWT access tokens.
- Authenticated current-user endpoint.
- Authenticated business/workspace creation and listing.
- Backend API tests for signup, login, token-protected routes, and duplicate accounts.

## API routes
- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me` (Bearer token required)
- `POST /api/v1/businesses` (Bearer token required)
- `GET /api/v1/businesses` (Bearer token required)

## Local setup (Windows PowerShell)
Run commands from the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item ..\.env.example .env
```

For local development the default SQLite database is used. Run the initial migration:

```powershell
$env:PYTHONPATH = "."
alembic upgrade head
```

Start the API:

```powershell
uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/docs` to try the routes.

Run tests:

```powershell
$env:PYTHONPATH = "."
pytest
```

## Security notes
- The sample JWT secret is a placeholder. Replace it with a long random secret in every real deployment.
- Use HTTPS, restrict CORS to trusted origins, and configure secrets outside source control before deployment.
- Access tokens expire after 30 minutes by default. Refresh tokens, password reset, email verification, rate limiting, and production secret enforcement are not included in this sprint.
- This is an initial account/workspace foundation, not yet a complete production authentication system.
- Business records must be queried through membership-scoped authorization; future business modules must never trust a client-supplied business ID alone.

## Acceptance criteria
1. Signup stores a password hash, never the plain password.
2. Login returns a short-lived JWT for valid credentials.
3. Invalid credentials and missing tokens are rejected.
4. Users can create and list only their own memberships' workspaces.
5. Alembic can create the initial schema.
6. Automated backend tests pass in CI.
