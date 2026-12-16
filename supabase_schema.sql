-- ============================================================
-- ACE-ERP Supabase Schema
-- Run this entire file in Supabase SQL Editor
-- Project: https://supabase.com/dashboard
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password      TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','faculty','student')) DEFAULT 'student',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  avatar        TEXT,
  notif_email   BOOLEAN NOT NULL DEFAULT TRUE,
  notif_in_app  BOOLEAN NOT NULL DEFAULT TRUE,
  notif_sms     BOOLEAN NOT NULL DEFAULT FALSE,
  reset_token   TEXT,
  reset_expire  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- STUDENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  roll_number    TEXT NOT NULL UNIQUE,
  department     TEXT NOT NULL,
  batch          TEXT NOT NULL,
  contact_number TEXT,
  address        TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_students_dept_batch ON students(department, batch);
CREATE INDEX IF NOT EXISTS idx_students_user_id    ON students(user_id);

-- ============================================================
-- STAFF
-- ============================================================
CREATE TABLE IF NOT EXISTS staff (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department   TEXT NOT NULL,
  designation  TEXT NOT NULL,
  joining_date DATE NOT NULL,
  salary       NUMERIC(12,2) NOT NULL,
  phone        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- COURSES
-- ============================================================
CREATE TABLE IF NOT EXISTS courses (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code       TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  credits    INTEGER NOT NULL,
  faculty_id UUID REFERENCES users(id) ON DELETE SET NULL,
  department TEXT NOT NULL,
  semester   INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ATTENDANCE
-- ============================================================
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id  UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(course_id, date)
);
CREATE INDEX IF NOT EXISTS idx_att_course_date ON attendance_sessions(course_id, date);

CREATE TABLE IF NOT EXISTS attendance_records (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status     TEXT NOT NULL CHECK (status IN ('Present','Absent','Late')) DEFAULT 'Present',
  UNIQUE(session_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_att_records_student ON attendance_records(student_id);

-- ============================================================
-- EXAMS
-- ============================================================
CREATE TABLE IF NOT EXISTS exams (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  date        DATE NOT NULL,
  total_marks INTEGER NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- RESULTS
-- ============================================================
CREATE TABLE IF NOT EXISTS results (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id        UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id     UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  marks_obtained NUMERIC(6,2) NOT NULL,
  grade          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(exam_id, student_id)
);

-- ============================================================
-- FEES
-- ============================================================
CREATE TABLE IF NOT EXISTS fees (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id     UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount         NUMERIC(12,2) NOT NULL,
  type           TEXT NOT NULL,
  due_date       DATE NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('Pending','Paid')) DEFAULT 'Pending',
  transaction_id TEXT,
  payment_date   DATE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_fees_student ON fees(student_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notification_broadcasts (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  message        TEXT NOT NULL,
  type           TEXT NOT NULL DEFAULT 'info',
  channel        TEXT NOT NULL CHECK (channel IN ('inApp','email')) DEFAULT 'inApp',
  audience_recipient_id UUID REFERENCES users(id) ON DELETE SET NULL,
  audience_roles TEXT[],
  audience_all_active BOOLEAN DEFAULT TRUE,
  matched_users  INTEGER DEFAULT 0,
  in_app_created INTEGER DEFAULT 0,
  email_planned  INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  broadcast_id UUID REFERENCES notification_broadcasts(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  message      TEXT NOT NULL,
  read         BOOLEAN NOT NULL DEFAULT FALSE,
  type         TEXT NOT NULL DEFAULT 'info',
  channel      TEXT NOT NULL CHECK (channel IN ('inApp','email')) DEFAULT 'inApp',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_recipient ON notifications(recipient_id);

-- ============================================================
-- LIBRARY BOOKS
-- ============================================================
CREATE TABLE IF NOT EXISTS books (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title      TEXT NOT NULL,
  author     TEXT NOT NULL,
  isbn       TEXT NOT NULL UNIQUE,
  category   TEXT NOT NULL,
  quantity   INTEGER NOT NULL CHECK (quantity >= 0),
  available  INTEGER NOT NULL CHECK (available >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- HOSTEL ROOMS
-- ============================================================
CREATE TABLE IF NOT EXISTS hostel_rooms (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  room_number TEXT NOT NULL,
  capacity    INTEGER NOT NULL,
  occupied    INTEGER NOT NULL DEFAULT 0,
  type        TEXT NOT NULL CHECK (type IN ('Boys','Girls')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TIMETABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS timetable (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  day           TEXT NOT NULL CHECK (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  start_time    TEXT NOT NULL,
  end_time      TEXT NOT NULL,
  subject       TEXT NOT NULL,
  class_or_batch TEXT NOT NULL,
  teacher       TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type     TEXT NOT NULL,
  size_bytes    INTEGER NOT NULL,
  file_name     TEXT NOT NULL,
  uploaded_by   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- BATCHES
-- ============================================================
CREATE TABLE IF NOT EXISTS batches (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  year       INTEGER NOT NULL,
  department TEXT NOT NULL,
  name       TEXT NOT NULL,
  sections   TEXT[] DEFAULT '{}',
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(year, department, name)
);

-- ============================================================
-- INSTITUTION SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS institution_settings (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_name    TEXT NOT NULL,
  email_domain        TEXT NOT NULL,
  contact_email       TEXT NOT NULL,
  academic_year_start INTEGER NOT NULL,
  academic_year_end   INTEGER NOT NULL,
  updated_by          UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AUTO-UPDATE updated_at trigger function
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','students','staff','courses',
    'attendance_sessions','attendance_records',
    'exams','results','fees',
    'notification_broadcasts','notifications',
    'books','hostel_rooms','timetable',
    'documents','batches','institution_settings'
  ]
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_updated_at ON %I;
       CREATE TRIGGER trg_updated_at
       BEFORE UPDATE ON %I
       FOR EACH ROW EXECUTE FUNCTION update_updated_at();',
      t, t
    );
  END LOOP;
END;
$$;

-- ============================================================
-- SEED: Default admin user (password = admin123 bcrypt hash)
-- Generate a fresh hash with: node -e "require('bcryptjs').hash('admin123',10).then(console.log)"
-- and replace the hash below before running in production.
-- ============================================================
INSERT INTO users (name, email, password, role, is_active)
VALUES (
  'System Admin',
  'admin@university.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- placeholder hash
  'admin',
  TRUE
)
ON CONFLICT (email) DO NOTHING;
