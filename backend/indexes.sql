-- ============================================================
-- ACE-ERP Performance Indexes
-- Run after supabase_schema.sql
-- ============================================================

-- fees: most queried table (finance, analytics)
CREATE INDEX IF NOT EXISTS idx_fees_student_id   ON fees(student_id);
CREATE INDEX IF NOT EXISTS idx_fees_status        ON fees(status);
CREATE INDEX IF NOT EXISTS idx_fees_due_date      ON fees(due_date);
CREATE INDEX IF NOT EXISTS idx_fees_payment_date  ON fees(payment_date);

-- results: exam analytics aggregations
CREATE INDEX IF NOT EXISTS idx_results_exam_id    ON results(exam_id);
CREATE INDEX IF NOT EXISTS idx_results_student_id ON results(student_id);

-- attendance: daily trend queries
CREATE INDEX IF NOT EXISTS idx_att_records_session_id ON attendance_records(session_id);

-- users: login lookup + signupsByDay
CREATE INDEX IF NOT EXISTS idx_users_email      ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
CREATE INDEX IF NOT EXISTS idx_users_role       ON users(role);

-- refresh_tokens: rotation lookup
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id    ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);

-- notifications: unread count per user
CREATE INDEX IF NOT EXISTS idx_notif_recipient_read ON notifications(recipient_id, read);

-- enrollments: course/student lookups
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id  ON enrollments(course_id);

-- exams: faculty exam list
CREATE INDEX IF NOT EXISTS idx_exams_course_id ON exams(course_id);
CREATE INDEX IF NOT EXISTS idx_exams_date      ON exams(date);
