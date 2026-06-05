## Skynet EPR (Electronic Progress & Performance Record) _

Production-quality monorepo web app for a flight training academy to manage **Students**, **Instructors**, training progress, and structured **EPR (Electronic Progress & Performance Record)** reviews.

### Tech stack

- **Backend**: Node.js + TypeScript, Express.js, PostgreSQL, Knex (migrations/queries)
- **Frontend**: React + TypeScript, Tailwind CSS (Vite)
- **Repo**: Monorepo (`backend/`, `frontend/`)

### Prerequisites

- Node.js 18+ (recommended 20+)
- PostgreSQL 13+ (or Docker Desktop to run Postgres in a container)

### Setup (Windows / PowerShell)

#### Option 1 (recommended): Install PostgreSQL locally

Install PostgreSQL, create a database, and set env vars:

- Create DB: `skynet_epr`
- Copy `backend/.env.example` → `backend/.env` and set `DATABASE_URL`

Example `DATABASE_URL`:

- `postgres://postgres:postgres@localhost:5432/skynet_epr`

#### Option 2: Run PostgreSQL via Docker Desktop

If you prefer Docker, install **Docker Desktop** and start a Postgres container (example):

```bash
docker run --name skynet-epr-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=skynet_epr -p 5432:5432 -d postgres:15
```

Then keep `backend/.env` as:

- `DATABASE_URL=postgres://postgres:postgres@localhost:5432/skynet_epr`

Install dependencies:

```bash
npm install
```

Run migrations:

```bash
npm run migrate:latest -w backend
```

Run seeds:

```bash
npm run seed:run -w backend
```

Start backend (http://localhost:4000):

```bash
npm run dev -w backend
```

Start frontend (http://localhost:5173):

```bash
npm run dev -w frontend
```

### Simulated authentication / roles

This project uses a fake header: **`x-user-id`**.

- The frontend has a **Simulated user** dropdown (admin / instructor / student).
- The backend enforces **Option B — Role-based UX**:
  - **Instructor**: can create EPRs for students; can view EPRs they wrote; can edit only EPRs they wrote.
  - **Student**: can only view their own EPRs (attempting to access another person’s EPRs returns **HTTP 403**).
  - **Admin**: can view and edit all EPRs.

Seeded IDs used by the frontend:

- Admin: `1`
- Instructor: `10`
- Student: `100`

### API endpoints implemented

- **People directory**: `GET /api/people?role=student|instructor&search=...`
- **EPR list**: `GET /api/epr?personId=...`
- **EPR detail**: `GET /api/epr/:id`
- **Create EPR**: `POST /api/epr`
- **Update EPR**: `PATCH /api/epr/:id`

Level 2 features:

- **Option A (Progress summary)**: `GET /api/epr/summary/:personId`
- **Option C (AI assist stub)**: `POST /api/epr/assist`

### How I used AI in this project

- Used AI to generate the initial monorepo scaffold, migrations/seeds, and the clean route/controller/service structure.
- Used AI to implement strict request validation and role-based access rules without changing the required endpoint shapes.
- Used AI to draft the React screens with loading/error states and the Option A/B/C enhancements.

