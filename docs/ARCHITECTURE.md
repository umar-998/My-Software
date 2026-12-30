# My-Software — Architecture

## Product direction

My-Software is a modular business management platform for clinics, shops, and other businesses. Users will be able to manage multiple separate business workspaces, with modules enabled according to each business's needs.

## Technology direction
- Web: React + TypeScript + Vite.
- API: Python + FastAPI.
- Data layer: SQLAlchemy + Alembic.
- Hosted database: PostgreSQL.
- Desktop direction: Tauri 2.
- Offline direction: local SQLite for desktop and browser storage for the PWA, with a synchronization layer.

## Main components
1. Identity and access: users, memberships, roles, permissions, sessions.
2. Workspace core: businesses, settings, module activation.
3. Business modules: clinic, inventory, sales, invoices, accounting, employees, reports.
4. Platform administration: separate Super Admin access.
5. Synchronization: queued offline operations, retry handling, idempotency, conflict resolution.

## Tenant isolation
Every business-owned record must be scoped to a business/workspace identifier. The API must verify membership and permissions on every request. PostgreSQL Row Level Security is a planned additional safeguard, not a replacement for application authorization.

## Security
- Never commit real secrets or production credentials.
- Use HTTPS and secure password hashing when authentication is implemented.
- Apply least-privilege permissions and tenant isolation.
- Keep audit records for sensitive administrative changes.
- Define retention, backup, and restore procedures before storing real customer or patient data.
- Never treat sample dashboard values as real business metrics.

## Offline synchronization
Store offline changes locally with unique operation identifiers and queue them for synchronization. The server should make retries idempotent. Conflicting edits must be detected and surfaced for resolution rather than silently overwriting newer data.

## Current scope
Sprint 01 establishes the frontend shell and API health endpoint. Authentication, database models, migrations, tenant-aware APIs, and real business data are future sprint work.
