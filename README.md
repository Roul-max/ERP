# ACE ERP — University Management System

A production-ready, full-stack University ERP built with React, Node.js, and PostgreSQL. Features role-based access for Admin, Faculty, and Student users with real-time notifications, analytics, and a complete academic management suite.

**Live Demo → [aceerp.vercel.app](https://aceerp.vercel.app)**

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@university.com | admin123 |
| Faculty | ananya.sharma@university.com | faculty123 |
| Student | cs-2026-001@university.com | student123 |

---

## Tech Stack

**Frontend**
- React 18 + TypeScript + Vite
- Tailwind CSS with dark/light mode
- Recharts for analytics dashboards
- React Hook Form + Zod for form validation
- Axios with automatic JWT refresh token interceptor + request queue
- Socket.io client for real-time notifications
- Custom data hooks (`useStudents`, `useFees`, `useAnalytics`, `useBooks`) — no inline fetch logic in pages

**Backend**
- Node.js + Express + TypeScript
- PostgreSQL via raw `pg` driver — no ORM
- JWT access tokens (15 min) with embedded claims — zero DB hit per authenticated request
- Refresh token rotation (7 days) stored as SHA-256 hash in DB, served via httpOnly cookie
- Zod validation on every route (students, courses, exams, finance, hostel, library)
- Consistent `{ success, data }` response envelope across all endpoints
- Winston structured logging
- Socket.io for real-time broadcast
- Fail-fast env validation on startup — throws before server binds if required vars are missing

**Infrastructure**
- Frontend: Vercel
- Backend: Render
- Database: Supabase (PostgreSQL)
- CI: GitHub Actions — typecheck + tests + Docker build on every push

---

## Architecture

```
┌─────────────────┐     HTTPS      ┌──────────────────────┐
│  Vercel (React) │ ─────────────► │  Render (Express API) │
│  + Vite build   │                │  + Socket.io          │
└─────────────────┘                └──────────┬───────────┘
                                              │ pg pool (max 10)
                                   ┌──────────▼───────────┐
                                   │  Supabase PostgreSQL  │
                                   │  + 21 perf indexes    │
                                   └──────────────────────┘
```

**Auth flow**
1. `POST /auth/login` → returns 15-min JWT (stored in `localStorage`) + sets 7-day refresh token in httpOnly cookie
2. JWT payload carries `{ id, name, email, role }` — `protect` middleware reads claims directly, **no DB query per request**
3. Axios interceptor catches 401 → calls `POST /auth/refresh` → rotates refresh token → retries original request transparently via queue
4. `POST /auth/logout` → deletes hashed refresh token from DB + clears cookie

---

## Features

### Admin
- **Dashboard** — live KPI cards, department breakdown, upcoming exams
- **Students** — paginated CRUD with search, department/batch filters, sort
- **Academics** — course management, batch/section configuration
- **Attendance** — session-based attendance with daily trend charts
- **Exams & Results** — create exams, publish results with auto-grading (A+/A/B+…)
- **Finance** — fee ledger grouped by student, PDF export, paid/pending breakdown
- **HR & Payroll** — staff directory, monthly payroll summary by department
- **Library** — paginated book catalog with search and availability tracking
- **Hostel** — paginated room management with occupancy bars and type filter
- **Timetable** — weekly schedule builder
- **Documents** — base64 file upload/download
- **Analytics** — revenue trends, fee mix, attendance charts, academic performance
- **Reports** — CSV export for attendance, fees, and performance data
- **Notifications** — broadcast to roles or individual users via Socket.io
- **Audit Log** — full action trail across all modules
- **Settings** — institution profile management

### Faculty
- My Courses, Mark Attendance (from real enrollments), Create Exams, Publish Results

### Student
- My Attendance (per-course breakdown + low attendance warnings), My Fees (pay online), My Results (GPA calculator + PDF export), My Courses, Library, Documents

---

## Project Structure

```
ace-erp/
├── backend/
│   ├── src/
│   │   ├── config/        # db (pool config), logger, socket, env (fail-fast validation)
│   │   ├── controllers/   # asyncHandler + Zod validation + respond helper
│   │   ├── services/      # Business logic + raw SQL queries
│   │   ├── middleware/    # JWT auth (zero DB hit), audit log, rate limiter
│   │   ├── routes/        # Express routers (17 modules)
│   │   ├── utils/         # AppError, asyncHandler, validate, respond
│   │   └── validators/    # Zod schemas (student, course, exam, finance, hostel, library)
│   ├── tests/             # Jest + Supertest (6 suites, 19 tests)
│   └── indexes.sql        # 21 performance indexes — run once after schema
└── frontend/
    └── src/
        ├── pages/         # admin/ faculty/ student/
        ├── components/    # Reusable UI — Card, Button, Modal, Table, MetricCard…
        ├── hooks/         # useStudents, useFees, useAnalytics, useBooks
        ├── context/       # AuthContext (forced logout on refresh failure), ThemeContext
        └── api/           # Axios client with refresh interceptor + request queue
```

---

## API Reference

Base URL: `https://ace-erp-backend.onrender.com/api/v1`

All protected routes require `Authorization: Bearer <token>`. All responses follow `{ success: true, data | ...pagination }`.

| Module | Method | Endpoint |
|--------|--------|----------|
| Auth | POST | `/auth/login`, `/auth/refresh`, `/auth/logout` |
| Auth | GET | `/auth/me` |
| Students | GET, POST | `/students` |
| Students | PUT, DELETE | `/students/:id` |
| Courses | GET, POST | `/courses` |
| Courses | GET | `/courses/my` (faculty) |
| Attendance | POST | `/attendance` |
| Attendance | GET | `/attendance/my` |
| Exams | POST | `/exams`, `/exams/results` |
| Exams | GET | `/exams/faculty`, `/exams/my-results`, `/exams/:id/results` |
| Finance | GET | `/finance/all`, `/finance/my` |
| Finance | PUT | `/finance/:id/pay` |
| Analytics | GET | `/analytics/overview` |
| Staff | GET, POST | `/staff` |
| Staff | PUT, DELETE | `/staff/:id` |
| Staff | GET | `/staff/payroll/summary` |
| Library | GET, POST | `/library` |
| Library | PUT, DELETE | `/library/:id` |
| Hostel | GET, POST | `/hostel` |
| Hostel | PUT, DELETE | `/hostel/:id` |
| Notifications | GET, POST | `/notifications` |
| Audit | GET | `/audit` |
| + more | | Timetable, Documents, Academics, Enrollments, Settings |

Health check: `GET /api/v1/health` → `{ "status": "UP", "db": "UP" }`

---

## Local Development

### Prerequisites
- Node.js 20+
- PostgreSQL (local, Docker, or Supabase)

### Setup

```bash
git clone https://github.com/your-username/ace-erp.git
cd ace-erp

# Install dependencies
npm --prefix backend install
npm --prefix frontend install

# Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env — set DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, FRONTEND_URL

cp frontend/.env.example frontend/.env
# Leave VITE_API_URL empty to use the Vite dev proxy

# Apply schema + indexes
psql $DATABASE_URL -f supabase_schema.sql
psql $DATABASE_URL -f supabase_additions.sql
psql $DATABASE_URL -f schema_fixes.sql
psql $DATABASE_URL -f backend/indexes.sql

# Seed demo data (48 students, 55 users, ~3000 fee records)
npm --prefix backend run seed

# Start both servers
npm run dev
# Backend → http://localhost:5001
# Frontend → http://localhost:5173
```

### Environment Variables

**Backend**
```
PORT=5001
NODE_ENV=development
DATABASE_URL=postgresql://...
JWT_SECRET=<64-byte hex string>
JWT_REFRESH_SECRET=<64-byte hex string>
FRONTEND_URL=http://localhost:5173
RESEND_API_KEY=<optional — for password reset emails>
```

**Frontend**
```
VITE_API_URL=   # empty = use Vite proxy in dev; set to Render URL in production
```

---

## Testing

```bash
npm --prefix backend test
```

6 test suites · 19 tests covering auth endpoints, student service, exam service, finance service, attendance controller, and analytics overview.

---

## Performance

Query performance is covered by `backend/indexes.sql` — 21 indexes applied after schema creation:

- `fees(student_id)`, `fees(status)`, `fees(due_date)`, `fees(payment_date)` — finance and analytics queries
- `results(exam_id)`, `results(student_id)` — exam aggregations
- `attendance_records(session_id)` — daily trend charts
- `users(email)`, `users(created_at)`, `users(role)` — login and signup analytics
- `refresh_tokens(token_hash)`, `refresh_tokens(user_id)` — token rotation
- `notifications(recipient_id, read)` — unread count per user
- `enrollments(student_id)`, `enrollments(course_id)` — course/student lookups
- `exams(course_id)`, `exams(date)` — faculty exam list

---

## Deployment

| Service | Platform | Key config |
|---------|----------|------------|
| Frontend | Vercel | Root: `frontend` · `VITE_API_URL=<render-url>` |
| Backend | Render | Root: `backend` · Build: `npm ci && npm run build` · Start: `node dist/server.js` |
| Database | Supabase | `DATABASE_URL` set in Render environment · run `indexes.sql` once after schema |

CI runs on every push to `main` — TypeScript typecheck (both packages) → Jest tests → Docker build.
