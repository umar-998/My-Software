# My-Software API deployment

This directory contains the FastAPI backend. It can be deployed to any container hosting
platform that supports Docker.

## Container configuration

- Dockerfile: `backend/Dockerfile`
- Build context: `backend/`
- Container port: `8000` (the platform-provided `PORT` environment variable is honored)
- Health check: `/api/v1/health`

## Required production environment variables

Set these in the hosting provider's service settings. Do not commit secrets.

- `DATABASE_URL`: PostgreSQL connection URL for the production database.
- `JWT_SECRET_KEY`: a long, randomly generated secret; never use the development default.
- `APP_ENV=production`
- `ALLOWED_ORIGINS=https://my-software-cwl.pages.dev`

Optional settings include `API_V1_PREFIX`, `JWT_ALGORITHM`, and
`ACCESS_TOKEN_EXPIRE_MINUTES` as supported by the application settings.

## Database migration

Run this command from the backend working directory as a one-off release/pre-deploy command
after the production `DATABASE_URL` is configured:

```sh
alembic upgrade head
```

Do not start the service against a production database before applying migrations.

## Health check

After deployment, open `https://YOUR-API-HOST/api/v1/health`.
A healthy service returns JSON with `"status": "ok"`.

## Important

The frontend must be configured in Cloudflare Pages with the build-time variable
`VITE_API_BASE_URL=https://YOUR-API-HOST`, then redeployed. Replace the example host
with the actual backend URL. Never put database credentials or the JWT secret in frontend
variables.
