/*
# AttendX — Academic Structure (Departments, Classes, Subjects, Timetable, Timings)

1. New Tables
   - departments, classes, subjects, periods, timetable, timetable_exceptions
   - college_timing (1:1 per user, derived), break_timing, lunch_timing (derived)

2. Derived Timing Logic
   - college_timing.college_start = MIN(periods.start_time) for teaching periods.
   - college_timing.college_end = MAX(periods.end_time) for teaching periods.
   - break_timing / lunch_timing derived from gaps between consecutive teaching periods:
     gap < 25 minutes => Break; gap >= 25 minutes => Lunch.
   - recompute_timings() function + trg_periods_recompute trigger keep them in sync.

3. Security
   - All tables owner-scoped (user_id) with auth.uid() RLS.
*/
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  hod text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_departments_user_code ON public.departments(user_id, code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_departments_user ON public.departments(user_id);
CREATE TRIGGER trg_departments_updated_at BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_departments" ON public.departments;
CREATE POLICY "select_own_departments" ON public.departments FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_departments" ON public.departments;
CREATE POLICY "insert_own_departments" ON public.departments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_departments" ON public.departments;
CREATE POLICY "update_own_departments" ON public.departments FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_departments" ON public.departments;
CREATE POLICY "delete_own_departments" ON public.departments FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  name text NOT NULL,
  section text,
  year int CHECK (year BETWEEN 1 AND 5),
  capacity int CHECK (capacity >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_classes_user ON public.classes(user_id);
CREATE INDEX IF NOT EXISTS idx_classes_department ON public.classes(department_id);
CREATE TRIGGER trg_classes_updated_at BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_classes" ON public.classes;
CREATE POLICY "select_own_classes" ON public.classes FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_classes" ON public.classes;
CREATE POLICY "insert_own_classes" ON public.classes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_classes" ON public.classes;
CREATE POLICY "update_own_classes" ON public.classes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_classes" ON public.classes;
CREATE POLICY "delete_own_classes" ON public.classes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text NOT NULL,
  credits int CHECK (credits >= 0),
  is_theory boolean NOT NULL DEFAULT true,
  is_lab boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_subjects_user_code ON public.subjects(user_id, code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_subjects_user ON public.subjects(user_id);
CREATE INDEX IF NOT EXISTS idx_subjects_class ON public.subjects(class_id);
CREATE TRIGGER trg_subjects_updated_at BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_subjects" ON public.subjects;
CREATE POLICY "select_own_subjects" ON public.subjects FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_subjects" ON public.subjects;
CREATE POLICY "insert_own_subjects" ON public.subjects FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_subjects" ON public.subjects;
CREATE POLICY "update_own_subjects" ON public.subjects FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_subjects" ON public.subjects;
CREATE POLICY "delete_own_subjects" ON public.subjects FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  period_number int NOT NULL CHECK (period_number > 0),
  period_type period_type NOT NULL DEFAULT 'teaching',
  start_time time NOT NULL,
  end_time time NOT NULL,
  label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT periods_time_order CHECK (end_time > start_time)
);
ALTER TABLE public.periods ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_periods_user_number ON public.periods(user_id, period_number);
CREATE INDEX IF NOT EXISTS idx_periods_user_type ON public.periods(user_id, period_type, start_time);
CREATE TRIGGER trg_periods_updated_at BEFORE UPDATE ON public.periods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_periods" ON public.periods;
CREATE POLICY "select_own_periods" ON public.periods FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_periods" ON public.periods;
CREATE POLICY "insert_own_periods" ON public.periods FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_periods" ON public.periods;
CREATE POLICY "update_own_periods" ON public.periods FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_periods" ON public.periods;
CREATE POLICY "delete_own_periods" ON public.periods FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.timetable (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  faculty_id uuid,
  period_id uuid NOT NULL REFERENCES public.periods(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  room text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_timetable_slot ON public.timetable(class_id, day_of_week, period_id);
CREATE INDEX IF NOT EXISTS idx_timetable_user ON public.timetable(user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_class_day ON public.timetable(class_id, day_of_week);
CREATE TRIGGER trg_timetable_updated_at BEFORE UPDATE ON public.timetable
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_timetable" ON public.timetable;
CREATE POLICY "select_own_timetable" ON public.timetable FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_timetable" ON public.timetable;
CREATE POLICY "insert_own_timetable" ON public.timetable FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_timetable" ON public.timetable;
CREATE POLICY "update_own_timetable" ON public.timetable FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_timetable" ON public.timetable;
CREATE POLICY "delete_own_timetable" ON public.timetable FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.timetable_exceptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  date date NOT NULL,
  period_id uuid REFERENCES public.periods(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  faculty_id uuid,
  reason text,
  is_cancelled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.timetable_exceptions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_timetable_exceptions_class_date ON public.timetable_exceptions(class_id, date);
CREATE TRIGGER trg_timetable_exceptions_updated_at BEFORE UPDATE ON public.timetable_exceptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_timetable_exceptions" ON public.timetable_exceptions;
CREATE POLICY "select_own_timetable_exceptions" ON public.timetable_exceptions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_timetable_exceptions" ON public.timetable_exceptions;
CREATE POLICY "insert_own_timetable_exceptions" ON public.timetable_exceptions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_timetable_exceptions" ON public.timetable_exceptions;
CREATE POLICY "update_own_timetable_exceptions" ON public.timetable_exceptions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_timetable_exceptions" ON public.timetable_exceptions;
CREATE POLICY "delete_own_timetable_exceptions" ON public.timetable_exceptions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.college_timing (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  college_start time,
  college_end time,
  total_periods int NOT NULL DEFAULT 0,
  generated_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.college_timing ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_college_timing_updated_at BEFORE UPDATE ON public.college_timing
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_college_timing" ON public.college_timing;
CREATE POLICY "select_own_college_timing" ON public.college_timing FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_college_timing" ON public.college_timing;
CREATE POLICY "insert_own_college_timing" ON public.college_timing FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_college_timing" ON public.college_timing;
CREATE POLICY "update_own_college_timing" ON public.college_timing FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_college_timing" ON public.college_timing;
CREATE POLICY "delete_own_college_timing" ON public.college_timing FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.break_timing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Break',
  start_time time NOT NULL,
  end_time time NOT NULL,
  duration_minutes int NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT break_time_order CHECK (end_time > start_time)
);
ALTER TABLE public.break_timing ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_break_timing_user ON public.break_timing(user_id, start_time);
DROP POLICY IF EXISTS "select_own_break_timing" ON public.break_timing;
CREATE POLICY "select_own_break_timing" ON public.break_timing FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_break_timing" ON public.break_timing;
CREATE POLICY "insert_own_break_timing" ON public.break_timing FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_break_timing" ON public.break_timing;
CREATE POLICY "delete_own_break_timing" ON public.break_timing FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.lunch_timing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Lunch',
  start_time time NOT NULL,
  end_time time NOT NULL,
  duration_minutes int NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lunch_time_order CHECK (end_time > start_time)
);
ALTER TABLE public.lunch_timing ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_lunch_timing_user ON public.lunch_timing(user_id, start_time);
DROP POLICY IF EXISTS "select_own_lunch_timing" ON public.lunch_timing;
CREATE POLICY "select_own_lunch_timing" ON public.lunch_timing FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_lunch_timing" ON public.lunch_timing;
CREATE POLICY "insert_own_lunch_timing" ON public.lunch_timing FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_lunch_timing" ON public.lunch_timing;
CREATE POLICY "delete_own_lunch_timing" ON public.lunch_timing FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Function: recompute college/break/lunch timings from periods for a user.
CREATE OR REPLACE FUNCTION public.recompute_timings(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_start time;
  v_end time;
  v_count int;
  prev_end time;
  cur_start time;
  cur_end time;
  gap_min int;
BEGIN
  SELECT MIN(start_time), MAX(end_time), COUNT(*)
  INTO v_start, v_end, v_count
  FROM public.periods
  WHERE user_id = p_user_id AND period_type = 'teaching';

  INSERT INTO public.college_timing (user_id, college_start, college_end, total_periods, generated_at, updated_at)
  VALUES (p_user_id, v_start, v_end, v_count, now(), now())
  ON CONFLICT (user_id) DO UPDATE
  SET college_start = EXCLUDED.college_start,
      college_end = EXCLUDED.college_end,
      total_periods = EXCLUDED.total_periods,
      generated_at = now(),
      updated_at = now();

  DELETE FROM public.break_timing WHERE user_id = p_user_id;
  DELETE FROM public.lunch_timing WHERE user_id = p_user_id;

  prev_end := NULL;
  FOR cur_start, cur_end IN
    SELECT start_time, end_time FROM public.periods
    WHERE user_id = p_user_id AND period_type = 'teaching'
    ORDER BY start_time
  LOOP
    IF prev_end IS NOT NULL THEN
      gap_min := (EXTRACT(EPOCH FROM (cur_start - prev_end)) / 60)::int;
      IF gap_min > 0 THEN
        IF gap_min < 25 THEN
          INSERT INTO public.break_timing (user_id, label, start_time, end_time, duration_minutes, generated_at)
          VALUES (p_user_id, 'Break', prev_end, cur_start, gap_min, now());
        ELSE
          INSERT INTO public.lunch_timing (user_id, label, start_time, end_time, duration_minutes, generated_at)
          VALUES (p_user_id, 'Lunch', prev_end, cur_start, gap_min, now());
        END IF;
      END IF;
    END IF;
    prev_end := cur_end;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.trg_periods_recompute()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  PERFORM public.recompute_timings(COALESCE(NEW.user_id, OLD.user_id));
  RETURN COALESCE(NEW, OLD);
END $$;

DROP TRIGGER IF EXISTS trg_periods_after_change ON public.periods;
CREATE TRIGGER trg_periods_after_change
  AFTER INSERT OR UPDATE OR DELETE ON public.periods
  FOR EACH ROW EXECUTE FUNCTION public.trg_periods_recompute();
