/*
# AttendX — Faculty & Student Management

1. New Tables
   - faculty: faculty members (owner-scoped).
   - faculty_photos: photo metadata + storage path for each faculty.
   - faculty_attendance: daily attendance for faculty.
   - favorite_faculty: user's favorite faculty markers.
   - students: student records (owner-scoped).
   - student_photos: photo metadata + storage path for each student.
   - student_attendance: daily attendance per student per date.
   - attendance_history: immutable audit log of attendance changes.
   - attendance_statistics: aggregated per-student stats (present/absent/late counts + percentage).
   - student_notes: free-form notes per student.
   - favorite_students: user's favorite student markers.
   - birthday_records: generated birthday reminders (denormalized for quick lookup).
   - attendance_streaks: consecutive present/absent streaks per student.
   - champion_badges: attendance champion awards per student (tiered).

2. Relationships
   - faculty.user_id -> user_profiles; faculty_photos.faculty_id -> faculty.
   - students.user_id -> user_profiles; students.class_id -> classes; students.department_id -> departments.
   - student_attendance.student_id -> students; faculty_attendance.faculty_id -> faculty.
   - attendance_statistics is 1:1 per student (unique on student_id).

3. Security
   - All tables owner-scoped via user_id with auth.uid() RLS.
   - Child tables (photos, attendance, notes) carry their own user_id for direct ownership checks.
*/
CREATE TABLE IF NOT EXISTS public.faculty (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text,
  phone text,
  designation text,
  gender gender_type,
  date_of_birth date,
  joining_date date,
  employee_code text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_faculty_user_code ON public.faculty(user_id, employee_code) WHERE deleted_at IS NULL AND employee_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_faculty_user ON public.faculty(user_id);
CREATE INDEX IF NOT EXISTS idx_faculty_name_trgm ON public.faculty USING gin (name gin_trgm_ops);
CREATE TRIGGER trg_faculty_updated_at BEFORE UPDATE ON public.faculty
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_faculty" ON public.faculty;
CREATE POLICY "select_own_faculty" ON public.faculty FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_faculty" ON public.faculty;
CREATE POLICY "insert_own_faculty" ON public.faculty FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_faculty" ON public.faculty;
CREATE POLICY "update_own_faculty" ON public.faculty FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_faculty" ON public.faculty;
CREATE POLICY "delete_own_faculty" ON public.faculty FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.faculty_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  thumbnail_path text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.faculty_photos ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_faculty_photos_faculty ON public.faculty_photos(faculty_id);
CREATE TRIGGER trg_faculty_photos_updated_at BEFORE UPDATE ON public.faculty_photos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_faculty_photos" ON public.faculty_photos;
CREATE POLICY "select_own_faculty_photos" ON public.faculty_photos FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_faculty_photos" ON public.faculty_photos;
CREATE POLICY "insert_own_faculty_photos" ON public.faculty_photos FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_faculty_photos" ON public.faculty_photos;
CREATE POLICY "update_own_faculty_photos" ON public.faculty_photos FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_faculty_photos" ON public.faculty_photos;
CREATE POLICY "delete_own_faculty_photos" ON public.faculty_photos FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.faculty_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE CASCADE,
  date date NOT NULL,
  status attendance_status NOT NULL,
  check_in_time timestamptz,
  check_out_time timestamptz,
  source attendance_source NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.faculty_attendance ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_faculty_attendance_faculty_date ON public.faculty_attendance(faculty_id, date);
CREATE INDEX IF NOT EXISTS idx_faculty_attendance_user_date ON public.faculty_attendance(user_id, date);
CREATE TRIGGER trg_faculty_attendance_updated_at BEFORE UPDATE ON public.faculty_attendance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_faculty_attendance" ON public.faculty_attendance;
CREATE POLICY "select_own_faculty_attendance" ON public.faculty_attendance FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_faculty_attendance" ON public.faculty_attendance;
CREATE POLICY "insert_own_faculty_attendance" ON public.faculty_attendance FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_faculty_attendance" ON public.faculty_attendance;
CREATE POLICY "update_own_faculty_attendance" ON public.faculty_attendance FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_faculty_attendance" ON public.faculty_attendance;
CREATE POLICY "delete_own_faculty_attendance" ON public.faculty_attendance FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.favorite_faculty (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.favorite_faculty ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_favorite_faculty ON public.favorite_faculty(user_id, faculty_id);
DROP POLICY IF EXISTS "select_own_favorite_faculty" ON public.favorite_faculty;
CREATE POLICY "select_own_favorite_faculty" ON public.favorite_faculty FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_favorite_faculty" ON public.favorite_faculty;
CREATE POLICY "insert_own_favorite_faculty" ON public.favorite_faculty FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_favorite_faculty" ON public.favorite_faculty;
CREATE POLICY "delete_own_favorite_faculty" ON public.favorite_faculty FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  roll_number text NOT NULL,
  name text NOT NULL,
  email text,
  phone text,
  gender gender_type,
  date_of_birth date,
  admission_date date,
  guardian_name text,
  guardian_phone text,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_students_user_roll ON public.students(user_id, roll_number) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_students_user ON public.students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_class ON public.students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_name_trgm ON public.students USING gin (name gin_trgm_ops);
CREATE TRIGGER trg_students_updated_at BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_students" ON public.students;
CREATE POLICY "select_own_students" ON public.students FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_students" ON public.students;
CREATE POLICY "insert_own_students" ON public.students FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_students" ON public.students;
CREATE POLICY "update_own_students" ON public.students FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_students" ON public.students;
CREATE POLICY "delete_own_students" ON public.students FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.student_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  thumbnail_path text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.student_photos ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_student_photos_student ON public.student_photos(student_id);
CREATE TRIGGER trg_student_photos_updated_at BEFORE UPDATE ON public.student_photos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_student_photos" ON public.student_photos;
CREATE POLICY "select_own_student_photos" ON public.student_photos FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_student_photos" ON public.student_photos;
CREATE POLICY "insert_own_student_photos" ON public.student_photos FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_student_photos" ON public.student_photos;
CREATE POLICY "update_own_student_photos" ON public.student_photos FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_student_photos" ON public.student_photos;
CREATE POLICY "delete_own_student_photos" ON public.student_photos FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.student_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  date date NOT NULL,
  period_id uuid REFERENCES public.periods(id) ON DELETE SET NULL,
  status attendance_status NOT NULL,
  source attendance_source NOT NULL DEFAULT 'manual',
  marked_by uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.student_attendance ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_student_attendance ON public.student_attendance(student_id, date, period_id) WHERE period_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_student_attendance_user_date ON public.student_attendance(user_id, date);
CREATE INDEX IF NOT EXISTS idx_student_attendance_student_date ON public.student_attendance(student_id, date);
CREATE INDEX IF NOT EXISTS idx_student_attendance_subject ON public.student_attendance(subject_id, date);
CREATE TRIGGER trg_student_attendance_updated_at BEFORE UPDATE ON public.student_attendance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_student_attendance" ON public.student_attendance;
CREATE POLICY "select_own_student_attendance" ON public.student_attendance FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_student_attendance" ON public.student_attendance;
CREATE POLICY "insert_own_student_attendance" ON public.student_attendance FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_student_attendance" ON public.student_attendance;
CREATE POLICY "update_own_student_attendance" ON public.student_attendance FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_student_attendance" ON public.student_attendance;
CREATE POLICY "delete_own_student_attendance" ON public.student_attendance FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.attendance_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  attendance_id uuid REFERENCES public.student_attendance(id) ON DELETE SET NULL,
  old_status attendance_status,
  new_status attendance_status,
  changed_by uuid,
  changed_at timestamptz NOT NULL DEFAULT now(),
  reason text
);
ALTER TABLE public.attendance_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_attendance_history_student ON public.attendance_history(student_id, changed_at DESC);
DROP POLICY IF EXISTS "select_own_attendance_history" ON public.attendance_history;
CREATE POLICY "select_own_attendance_history" ON public.attendance_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_attendance_history" ON public.attendance_history;
CREATE POLICY "insert_own_attendance_history" ON public.attendance_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_attendance_history" ON public.attendance_history;
CREATE POLICY "delete_own_attendance_history" ON public.attendance_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.attendance_statistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  total_days int NOT NULL DEFAULT 0,
  present_days int NOT NULL DEFAULT 0,
  absent_days int NOT NULL DEFAULT 0,
  late_days int NOT NULL DEFAULT 0,
  on_duty_days int NOT NULL DEFAULT 0,
  leave_days int NOT NULL DEFAULT 0,
  attendance_percentage numeric(5,2) NOT NULL DEFAULT 0 CHECK (attendance_percentage BETWEEN 0 AND 100),
  best_attendance_day date,
  worst_attendance_day date,
  current_streak int NOT NULL DEFAULT 0,
  longest_streak int NOT NULL DEFAULT 0,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance_statistics ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_attendance_statistics_student ON public.attendance_statistics(student_id);
CREATE TRIGGER trg_attendance_statistics_updated_at BEFORE UPDATE ON public.attendance_statistics
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_attendance_statistics" ON public.attendance_statistics;
CREATE POLICY "select_own_attendance_statistics" ON public.attendance_statistics FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_attendance_statistics" ON public.attendance_statistics;
CREATE POLICY "insert_own_attendance_statistics" ON public.attendance_statistics FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_attendance_statistics" ON public.attendance_statistics;
CREATE POLICY "update_own_attendance_statistics" ON public.attendance_statistics FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_attendance_statistics" ON public.attendance_statistics;
CREATE POLICY "delete_own_attendance_statistics" ON public.attendance_statistics FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.student_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  content text NOT NULL,
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.student_notes ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_student_notes_student ON public.student_notes(student_id, created_at DESC);
CREATE TRIGGER trg_student_notes_updated_at BEFORE UPDATE ON public.student_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_student_notes" ON public.student_notes;
CREATE POLICY "select_own_student_notes" ON public.student_notes FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_student_notes" ON public.student_notes;
CREATE POLICY "insert_own_student_notes" ON public.student_notes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_student_notes" ON public.student_notes;
CREATE POLICY "update_own_student_notes" ON public.student_notes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_student_notes" ON public.student_notes;
CREATE POLICY "delete_own_student_notes" ON public.student_notes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.favorite_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.favorite_students ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_favorite_students ON public.favorite_students(user_id, student_id);
DROP POLICY IF EXISTS "select_own_favorite_students" ON public.favorite_students;
CREATE POLICY "select_own_favorite_students" ON public.favorite_students FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_favorite_students" ON public.favorite_students;
CREATE POLICY "insert_own_favorite_students" ON public.favorite_students FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_favorite_students" ON public.favorite_students;
CREATE POLICY "delete_own_favorite_students" ON public.favorite_students FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.birthday_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE,
  faculty_id uuid REFERENCES public.faculty(id) ON DELETE CASCADE,
  name text NOT NULL,
  date_of_birth date NOT NULL,
  upcoming_birthday date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT birthday_owner_check CHECK (student_id IS NOT NULL OR faculty_id IS NOT NULL)
);
ALTER TABLE public.birthday_records ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_birthday_records_user_upcoming ON public.birthday_records(user_id, upcoming_birthday);
DROP POLICY IF EXISTS "select_own_birthday_records" ON public.birthday_records;
CREATE POLICY "select_own_birthday_records" ON public.birthday_records FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_birthday_records" ON public.birthday_records;
CREATE POLICY "insert_own_birthday_records" ON public.birthday_records FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_birthday_records" ON public.birthday_records;
CREATE POLICY "update_own_birthday_records" ON public.birthday_records FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_birthday_records" ON public.birthday_records;
CREATE POLICY "delete_own_birthday_records" ON public.birthday_records FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.attendance_streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  streak_type streak_type NOT NULL DEFAULT 'consecutive_present',
  current_streak int NOT NULL DEFAULT 0,
  longest_streak int NOT NULL DEFAULT 0,
  streak_start_date date,
  streak_end_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance_streaks ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_attendance_streaks ON public.attendance_streaks(student_id, streak_type);
CREATE TRIGGER trg_attendance_streaks_updated_at BEFORE UPDATE ON public.attendance_streaks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_attendance_streaks" ON public.attendance_streaks;
CREATE POLICY "select_own_attendance_streaks" ON public.attendance_streaks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_attendance_streaks" ON public.attendance_streaks;
CREATE POLICY "insert_own_attendance_streaks" ON public.attendance_streaks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_attendance_streaks" ON public.attendance_streaks;
CREATE POLICY "update_own_attendance_streaks" ON public.attendance_streaks FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_attendance_streaks" ON public.attendance_streaks;
CREATE POLICY "delete_own_attendance_streaks" ON public.attendance_streaks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.champion_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  tier champion_tier NOT NULL DEFAULT 'bronze',
  attendance_percentage numeric(5,2) NOT NULL DEFAULT 0,
  awarded_for_period text,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.champion_badges ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_champion_badges_student ON public.champion_badges(student_id, awarded_at DESC);
DROP POLICY IF EXISTS "select_own_champion_badges" ON public.champion_badges;
CREATE POLICY "select_own_champion_badges" ON public.champion_badges FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_champion_badges" ON public.champion_badges;
CREATE POLICY "insert_own_champion_badges" ON public.champion_badges FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_champion_badges" ON public.champion_badges;
CREATE POLICY "update_own_champion_badges" ON public.champion_badges FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_champion_badges" ON public.champion_badges;
CREATE POLICY "delete_own_champion_badges" ON public.champion_badges FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
