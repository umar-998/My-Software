# Sprint 01 — Foundation

## Goal
Create a runnable frontend and backend foundation that can be extended into the modular business management platform.

## Included
- React + TypeScript + Vite frontend.
- Responsive starter workspace dashboard.
- FastAPI backend with root and health endpoints.
- Local development CORS settings.
- Backend health endpoint tests.
- PostgreSQL local service definition.
- Environment example and documentation.

## Not included yet
- User authentication or password reset.
- Business/workspace creation and membership management.
- Super Admin functionality.
- Patient/customer or inventory records.
- Billing and payment processing.
- Offline synchronization.
- Tauri desktop packaging.
- Production deployment configuration.

## Acceptance criteria
1. Frontend dependencies install and Vite starts.
2. Frontend build completes without TypeScript errors.
3. Backend starts successfully.
4. GET /api/v1/health returns status ok.
5. Backend tests pass.
6. No real secrets are committed.

## Run backend on Windows PowerShell

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs for API documentation. Run tests from backend with:

```powershell
pytest
```

## Run frontend in a new terminal

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Optional PostgreSQL
From the repository root, run:

```powershell
docker compose up -d postgres
```

The initial API health route does not require a database connection yet. Database integration and migrations are the next backend task.
