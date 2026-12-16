# ACE-ERP — University ERP System

A full-stack, production-ready University ERP with role-based access for **Admin**, **Faculty**, and **Student** users.

**Live Demo → [ace-erp.vercel.app](https://ace-erp.vercel.app)**

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@university.com | admin123 |
| Faculty | ananya.sharma@university.com | faculty123 |
| Student | cs-2026-001@university.com | student123 |

---

## Tech Stack

**Frontend**
- React 18 + TypeScript + Vite
- Tailwind CSS — dark/light mode
- Recharts — analytics charts
- React Hook Form + Zod — form validation
- Socket.io client — real-time notifications
- Axios — with refresh token interceptor

**Backend**
- Node.js + Express + TypeScript
- PostgreSQL (Supabase) — raw `pg` driver, no ORM
- JWT access tokens (15min) + refresh token rotation (7d, httpOnly cookie)
- Zod — request validation on all routes
- Winston — structured logging
- Socket.io — real-time broadcast

**Infrastructure**
- Frontend: Vercel
- Backend: Render
- Database: Supabase (PostgreSQL)
- CI: GitHub Actions — typecheck + tests + Docker build

---

## Features

### Admin
- **Dashboard** — live KPI cards (students, fees, attendance rate, unread notifications)
- **Students** — paginated CRUD with search, department/batch filters, sort
- **Courses** — create/edit courses, assign faculty
- **Attendance** — view attendance trends by day
- **Exams & Results** — create exams, publish results with auto-grading (A+/A/B+…)
- **Finance** — fee ledger grouped by student, PDF export, paid/pending breakdown
- **HR & Payroll** — staff directory, monthly payroll summary by department
- **Library** — book catalog with availability tracking
- **Hostel** — room management with occupancy progress bars
- **Timetable** — weekly schedule builder
- **Documents** — base64 file upload/download
- **Analytics & Reports** — fee collection chart, attendance trends, academic performance, CSV export
- **Notifications** — broadcast to roles or individual users
- **Audit Log** — full action trail
- **Settings** — institution profile

### Faculty
- My Courses, Mark Attendance (from real enrollments), Create Exams, Publish Results

### Student
- My Attendance, My Fees (pay online), My Results, My Courses, Library, Documents

---

## Architecture

```
┌─────────────────┐     HTTPS      ┌──────────────────────┐
│  Vercel (React) │ ─────────────► │  Render (Express API) │
│  + Vite build   │                │  + Socket.io          │
└─────────────────┘                └──────────┬───────────┘
                                              │ pg pool
                                   ┌──────────▼───────────┐
                                   │  Supabase PostgreSQL  │
                                   └──────────────────────┘
```

**Auth flow:**
1. `POST /auth/login` → returns 15min JWT (stored in `localStorage`) + sets 7d refresh token in httpOnly cookie
2. Axios interceptor catches 401 → calls `POST /auth/refresh` → rotates refresh token → retries original request
3. `protect` middleware reads user claims directly from JWT payload — **zero DB hit per request**
4. `POST /auth/logout` → deletes refresh token from DB + clears cookie

---

## Local Development

### Prerequisites
- Node.js 20+
- PostgreSQL (local, Docker, or Supabase)

### 1. Clone & install
```bash
git clone https://github.com/your-username/ace-erp.git
cd ace-erp
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure environment

```bash
# Backend
cp backend/.env.example backend/.env
# Set DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, FRONTEND_URL

# Frontend
cp frontend/.env.example frontend/.env
# Leave VITE_API_URL empty to use the Vite proxy
```

### 3. Run the schema
```bash
# Apply to your Postgres DB
psql $DATABASE_URL -f supabase_schema.sql
psql $DATABASE_URL -f supabase_additions.sql
psql $DATABASE_URL -f schema_fixes.sql
```

### 4. Seed demo data
```bash
npm --prefix backend run seed
```

### 5. Start
```bash
# Both together
npm run dev

# Or individually
npm run dev:backend   # http://localhost:5001
npm run dev:frontend  # http://localhost:5173
```

---

## API Overview

Base URL: `http://localhost:5001/api/v1`

All protected routes require `Authorization: Bearer <token>`.

| Module | Endpoints |
|--------|-----------|
| Auth | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| Students | `GET/POST /students`, `PUT/DELETE /students/:id` |
| Courses | `GET/POST /courses`, `GET /courses/my` (faculty) |
| Attendance | `POST /attendance`, `GET /attendance/my` |
| Exams | `POST /exams`, `POST /exams/results`, `GET /exams/my-results` |
| Finance | `GET /finance/all`, `GET /finance/my`, `PUT /finance/:id/pay` |
| Analytics | `GET /analytics/overview?rangeDays=30` |
| Notifications | `POST /notifications`, `GET /notifications` |
| + 8 more | Library, Hostel, Timetable, Documents, Academics, Staff, Settings, Audit |

Health check: `GET /api/v1/health` → `{ "status": "UP", "db": "UP" }`

---

## Testing

```bash
npm --prefix backend test
```

5 test suites covering: auth endpoints, student service, exam service, finance service, attendance controller.

---

## Deployment

| Service | Platform | Config |
|---------|----------|--------|
| Frontend | Vercel | Root: `frontend`, `VITE_API_URL=<render-url>` |
| Backend | Render | Root: `backend`, build: `npm ci && npm run build`, start: `node dist/server.js` |
| Database | Supabase | Set `DATABASE_URL` in Render env vars |

See [deployment notes](#) in the README for full env var list.

---

## Project Structure

```
ace-erp/
├── backend/
│   ├── src/
│   │   ├── controllers/   # Route handlers (asyncHandler + Zod validation)
│   │   ├── services/      # Business logic + DB queries
│   │   ├── middleware/    # auth (JWT, no DB hit), audit, rate limiter
│   │   ├── routes/        # Express routers
│   │   ├── utils/         # AppError, asyncHandler, validate
│   │   └── validators/    # Zod schemas
│   └── tests/             # Jest + Supertest
└── frontend/
    └── src/
        ├── pages/         # admin/ faculty/ student/
        ├── components/    # Reusable UI (Card, Button, Modal, Table…)
        ├── context/       # AuthContext, ThemeContext
        └── api/           # Axios client with refresh interceptor
```
