# Sprint 02 — Database, Authentication & Workspaces

## Scope
- SQLAlchemy session/settings, SQLite for local development and PostgreSQL via DATABASE_URL.
- Alembic initial migration for users, businesses, and memberships.
- Register, login, and current-user endpoints using Argon2 password hashing and signed JWT access tokens.
- Create and list business workspaces; creator receives the owner membership.
- Basic tests for authentication and workspace ownership.

## API
- POST /api/v1/auth/register
- POST /api/v1/auth/login
- GET /api/v1/auth/me (Bearer token)
- POST /api/v1/businesses (Bearer token)
- GET /api/v1/businesses (Bearer token)

## Local setup
1. Copy .env.example to .env and set a long random JWT_SECRET_KEY.
2. From backend: install requirements.
3. Run `alembic upgrade head`.
4. Start `uvicorn app.main:app --reload`.
5. Open /docs to try the endpoints.

## Security notes
- Passwords are stored only as Argon2 hashes.
- JWT secret must be replaced outside local development and never committed.
- Access tokens expire; refresh tokens, email verification, password reset, rate limiting, and MFA are not included yet.
- Workspace APIs only return workspaces for the authenticated user. Future business-owned data APIs must enforce membership and business scope server-side.
