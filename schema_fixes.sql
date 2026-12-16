-- ============================================================
-- ACE-ERP: Schema fixes migration
-- Run this entire file in Supabase SQL Editor
-- ============================================================

-- ============================================================
-- 1. TIMETABLE — add course_id FK, drop disconnected text cols
-- ============================================================
ALTER TABLE public.timetable
  ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS faculty_id UUID REFERENCES public.users(id) ON DELETE SET NULL;

-- Migrate existing text data best-effort (matches by name)
UPDATE public.timetable
SET
  course_id = c.id,
  faculty_id = u.id
FROM public.courses c,
     public.users u
WHERE public.timetable.subject = c.name
  AND u.name = public.timetable.teacher
  AND u.role = 'faculty';

-- subject/teacher kept for display fallback — do NOT drop them
-- (dropping would break existing rows that didn't match above)

CREATE INDEX IF NOT EXISTS idx_timetable_course   ON public.timetable(course_id);
CREATE INDEX IF NOT EXISTS idx_timetable_faculty  ON public.timetable(faculty_id);

-- ============================================================
-- 2. HOSTEL ALLOCATIONS — replace counter column with real table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.hostel_allocations (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id    UUID NOT NULL REFERENCES public.hostel_rooms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id)     ON DELETE CASCADE,
  allocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  vacated_at   TIMESTAMPTZ,
  CONSTRAINT hostel_allocations_unique UNIQUE (student_id, room_id)
);
CREATE INDEX IF NOT EXISTS idx_hostel_alloc_room    ON public.hostel_allocations(room_id);
CREATE INDEX IF NOT EXISTS idx_hostel_alloc_student ON public.hostel_allocations(student_id);

-- Keep occupied column but make it a computed view so it never drifts
CREATE OR REPLACE VIEW public.hostel_rooms_view AS
SELECT
  r.*,
  COUNT(a.id) FILTER (WHERE a.vacated_at IS NULL)::int AS occupied_live
FROM public.hostel_rooms r
LEFT JOIN public.hostel_allocations a ON a.room_id = r.id
GROUP BY r.id;

-- ============================================================
-- 3. DOCUMENTS — add storage_url column
-- ============================================================
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS storage_url TEXT,
  ADD COLUMN IF NOT EXISTS file_data   TEXT; -- base64 fallback for local dev

-- ============================================================
-- 4. RESULTS — ensure UNIQUE constraint exists
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'results_exam_student_unique'
  ) THEN
    ALTER TABLE public.results
      ADD CONSTRAINT results_exam_student_unique UNIQUE (exam_id, student_id);
  END IF;
END $$;

-- ============================================================
-- 5. STUDENTS — add batch_id FK alongside existing batch text
--    (keeps backward compat, adds proper relation)
-- ============================================================
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL;

-- Back-fill batch_id from matching batches.name
UPDATE public.students s
SET batch_id = b.id
FROM public.batches b
WHERE b.name = s.batch
  AND b.department = s.department
  AND s.batch_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_students_batch_id ON public.students(batch_id);

-- ============================================================
-- 6. ENROLLMENTS — already in supabase_additions.sql,
--    idempotent re-run safe
-- ============================================================
CREATE TABLE IF NOT EXISTS public.enrollments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id  UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  course_id   UUID NOT NULL REFERENCES public.courses(id)  ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT enrollments_unique UNIQUE (student_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON public.enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course  ON public.enrollments(course_id);

-- Seed from department match
INSERT INTO public.enrollments (student_id, course_id)
SELECT DISTINCT s.id, c.id
FROM public.students s
JOIN public.courses c ON c.department = s.department
ON CONFLICT DO NOTHING;

-- ============================================================
-- 7. REFRESH TOKENS — for access/refresh token rotation
-- ============================================================
CREATE TABLE IF NOT EXISTS public.refresh_tokens (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user    ON public.refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON public.refresh_tokens(expires_at);

-- Periodic cleanup of expired tokens (run via pg_cron or manually):
-- DELETE FROM public.refresh_tokens WHERE expires_at < NOW();

-- ============================================================
-- Done. Summary of changes:
--   timetable        → course_id + faculty_id FKs added
--   hostel_rooms     → hostel_allocations table + hostel_rooms_view
--   documents        → storage_url + file_data columns added
--   results          → UNIQUE(exam_id, student_id) guaranteed
--   students         → batch_id FK to batches table added
--   enrollments      → created (idempotent)
--   refresh_tokens   → created for JWT rotation
-- ============================================================
