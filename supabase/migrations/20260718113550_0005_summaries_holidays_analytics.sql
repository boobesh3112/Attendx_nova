/*
# AttendX — Attendance Summaries, Holidays, Analytics

1. New Tables
   - attendance_monthly_summaries: per student per month aggregate.
   - attendance_yearly_summaries: per student per year aggregate.
   - attendance_best_worst_days: best/worst attendance day per student.
   - attendance_champions: champion records per period.
   - holidays: government (Tamil Nadu) + custom holidays.
   - holiday_categories: categorization of holidays.
   - holiday_effects: effect of a holiday on attendance.
   - analytics_dashboard_stats: cached dashboard stats per user.
   - analytics_faculty: per-faculty analytics cache.
   - analytics_students: per-student analytics cache.
   - analytics_security_score: security score history per user.
   - analytics_performance_score: performance score history per user.
   - analytics_radar: radar chart data cache.
   - analytics_timeline: timeline data cache.
   - analytics_donut: donut chart data cache.
   - analytics_graph_cache: generic graph cache (JSONB payload).
   - analytics_cache: generic key/value analytics cache.

2. Holiday-Aware Attendance
   - attendance calculations should join against holidays for the same user + date
     and exclude/flag those days. The recompute_attendance_stats() function in a
     later migration handles this; holidays table stores the raw holiday data.

3. Security
   - All tables owner-scoped via user_id with auth.uid() RLS.
*/
CREATE TABLE IF NOT EXISTS public.attendance_monthly_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  year int NOT NULL,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  working_days int NOT NULL DEFAULT 0,
  present_days int NOT NULL DEFAULT 0,
  absent_days int NOT NULL DEFAULT 0,
  late_days int NOT NULL DEFAULT 0,
  on_duty_days int NOT NULL DEFAULT 0,
  leave_days int NOT NULL DEFAULT 0,
  holiday_days int NOT NULL DEFAULT 0,
  attendance_percentage numeric(5,2) NOT NULL DEFAULT 0,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance_monthly_summaries ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_monthly_summary ON public.attendance_monthly_summaries(student_id, year, month);
CREATE TRIGGER trg_attendance_monthly_summaries_updated_at BEFORE UPDATE ON public.attendance_monthly_summaries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_monthly_summaries" ON public.attendance_monthly_summaries;
CREATE POLICY "select_own_monthly_summaries" ON public.attendance_monthly_summaries FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_monthly_summaries" ON public.attendance_monthly_summaries;
CREATE POLICY "insert_own_monthly_summaries" ON public.attendance_monthly_summaries FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_monthly_summaries" ON public.attendance_monthly_summaries;
CREATE POLICY "update_own_monthly_summaries" ON public.attendance_monthly_summaries FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_monthly_summaries" ON public.attendance_monthly_summaries;
CREATE POLICY "delete_own_monthly_summaries" ON public.attendance_monthly_summaries FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.attendance_yearly_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  year int NOT NULL,
  working_days int NOT NULL DEFAULT 0,
  present_days int NOT NULL DEFAULT 0,
  absent_days int NOT NULL DEFAULT 0,
  late_days int NOT NULL DEFAULT 0,
  on_duty_days int NOT NULL DEFAULT 0,
  leave_days int NOT NULL DEFAULT 0,
  holiday_days int NOT NULL DEFAULT 0,
  attendance_percentage numeric(5,2) NOT NULL DEFAULT 0,
  best_month int,
  worst_month int,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance_yearly_summaries ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_yearly_summary ON public.attendance_yearly_summaries(student_id, year);
CREATE TRIGGER trg_attendance_yearly_summaries_updated_at BEFORE UPDATE ON public.attendance_yearly_summaries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_yearly_summaries" ON public.attendance_yearly_summaries;
CREATE POLICY "select_own_yearly_summaries" ON public.attendance_yearly_summaries FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_yearly_summaries" ON public.attendance_yearly_summaries;
CREATE POLICY "insert_own_yearly_summaries" ON public.attendance_yearly_summaries FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_yearly_summaries" ON public.attendance_yearly_summaries;
CREATE POLICY "update_own_yearly_summaries" ON public.attendance_yearly_summaries FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_yearly_summaries" ON public.attendance_yearly_summaries;
CREATE POLICY "delete_own_yearly_summaries" ON public.attendance_yearly_summaries FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.attendance_best_worst_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  best_day date,
  best_day_percentage numeric(5,2),
  worst_day date,
  worst_day_percentage numeric(5,2),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance_best_worst_days ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_best_worst_days ON public.attendance_best_worst_days(student_id);
CREATE TRIGGER trg_attendance_best_worst_days_updated_at BEFORE UPDATE ON public.attendance_best_worst_days
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_best_worst_days" ON public.attendance_best_worst_days;
CREATE POLICY "select_own_best_worst_days" ON public.attendance_best_worst_days FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_best_worst_days" ON public.attendance_best_worst_days;
CREATE POLICY "insert_own_best_worst_days" ON public.attendance_best_worst_days FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_best_worst_days" ON public.attendance_best_worst_days;
CREATE POLICY "update_own_best_worst_days" ON public.attendance_best_worst_days FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_best_worst_days" ON public.attendance_best_worst_days;
CREATE POLICY "delete_own_best_worst_days" ON public.attendance_best_worst_days FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.attendance_champions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  period_label text NOT NULL,
  period_start date,
  period_end date,
  attendance_percentage numeric(5,2) NOT NULL,
  tier champion_tier NOT NULL DEFAULT 'gold',
  awarded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance_champions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_attendance_champions_user ON public.attendance_champions(user_id, awarded_at DESC);
DROP POLICY IF EXISTS "select_own_attendance_champions" ON public.attendance_champions;
CREATE POLICY "select_own_attendance_champions" ON public.attendance_champions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_attendance_champions" ON public.attendance_champions;
CREATE POLICY "insert_own_attendance_champions" ON public.attendance_champions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_attendance_champions" ON public.attendance_champions;
CREATE POLICY "delete_own_attendance_champions" ON public.attendance_champions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.holiday_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.holiday_categories ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_holiday_categories_user_name ON public.holiday_categories(user_id, name);
CREATE TRIGGER trg_holiday_categories_updated_at BEFORE UPDATE ON public.holiday_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_holiday_categories" ON public.holiday_categories;
CREATE POLICY "select_own_holiday_categories" ON public.holiday_categories FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_holiday_categories" ON public.holiday_categories;
CREATE POLICY "insert_own_holiday_categories" ON public.holiday_categories FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_holiday_categories" ON public.holiday_categories;
CREATE POLICY "update_own_holiday_categories" ON public.holiday_categories FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_holiday_categories" ON public.holiday_categories;
CREATE POLICY "delete_own_holiday_categories" ON public.holiday_categories FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.holiday_categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  date date NOT NULL,
  end_date date,
  day_type day_type NOT NULL DEFAULT 'custom_holiday',
  is_government boolean NOT NULL DEFAULT false,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_holidays_user_date ON public.holidays(user_id, date);
CREATE INDEX IF NOT EXISTS idx_holidays_gov ON public.holidays(user_id, is_government) WHERE is_government = true;
CREATE TRIGGER trg_holidays_updated_at BEFORE UPDATE ON public.holidays
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_holidays" ON public.holidays;
CREATE POLICY "select_own_holidays" ON public.holidays FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_holidays" ON public.holidays;
CREATE POLICY "insert_own_holidays" ON public.holidays FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_holidays" ON public.holidays;
CREATE POLICY "update_own_holidays" ON public.holidays FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_holidays" ON public.holidays;
CREATE POLICY "delete_own_holidays" ON public.holidays FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.holiday_effects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  holiday_id uuid NOT NULL REFERENCES public.holidays(id) ON DELETE CASCADE,
  effect holiday_effect NOT NULL DEFAULT 'no_attendance',
  applies_to_class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.holiday_effects ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_holiday_effects_holiday ON public.holiday_effects(holiday_id);
DROP POLICY IF EXISTS "select_own_holiday_effects" ON public.holiday_effects;
CREATE POLICY "select_own_holiday_effects" ON public.holiday_effects FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_holiday_effects" ON public.holiday_effects;
CREATE POLICY "insert_own_holiday_effects" ON public.holiday_effects FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_holiday_effects" ON public.holiday_effects;
CREATE POLICY "update_own_holiday_effects" ON public.holiday_effects FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_holiday_effects" ON public.holiday_effects;
CREATE POLICY "delete_own_holiday_effects" ON public.holiday_effects FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Analytics tables (generic caches keyed by user)
CREATE TABLE IF NOT EXISTS public.analytics_dashboard_stats (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_dashboard_stats ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_analytics_dashboard_stats_updated_at BEFORE UPDATE ON public.analytics_dashboard_stats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_dashboard_stats" ON public.analytics_dashboard_stats;
CREATE POLICY "select_own_dashboard_stats" ON public.analytics_dashboard_stats FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_dashboard_stats" ON public.analytics_dashboard_stats;
CREATE POLICY "insert_own_dashboard_stats" ON public.analytics_dashboard_stats FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_dashboard_stats" ON public.analytics_dashboard_stats;
CREATE POLICY "update_own_dashboard_stats" ON public.analytics_dashboard_stats FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_dashboard_stats" ON public.analytics_dashboard_stats;
CREATE POLICY "delete_own_dashboard_stats" ON public.analytics_dashboard_stats FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_faculty (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE CASCADE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_faculty ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_faculty ON public.analytics_faculty(faculty_id);
CREATE TRIGGER trg_analytics_faculty_updated_at BEFORE UPDATE ON public.analytics_faculty
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_analytics_faculty" ON public.analytics_faculty;
CREATE POLICY "select_own_analytics_faculty" ON public.analytics_faculty FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_analytics_faculty" ON public.analytics_faculty;
CREATE POLICY "insert_own_analytics_faculty" ON public.analytics_faculty FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_analytics_faculty" ON public.analytics_faculty;
CREATE POLICY "update_own_analytics_faculty" ON public.analytics_faculty FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_analytics_faculty" ON public.analytics_faculty;
CREATE POLICY "delete_own_analytics_faculty" ON public.analytics_faculty FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_students ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_students ON public.analytics_students(student_id);
CREATE TRIGGER trg_analytics_students_updated_at BEFORE UPDATE ON public.analytics_students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_analytics_students" ON public.analytics_students;
CREATE POLICY "select_own_analytics_students" ON public.analytics_students FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_analytics_students" ON public.analytics_students;
CREATE POLICY "insert_own_analytics_students" ON public.analytics_students FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_analytics_students" ON public.analytics_students;
CREATE POLICY "update_own_analytics_students" ON public.analytics_students FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_analytics_students" ON public.analytics_students;
CREATE POLICY "delete_own_analytics_students" ON public.analytics_students FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_security_score (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  score int NOT NULL CHECK (score BETWEEN 0 AND 100),
  breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_security_score ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_analytics_security_score_user ON public.analytics_security_score(user_id, computed_at DESC);
DROP POLICY IF EXISTS "select_own_security_score" ON public.analytics_security_score;
CREATE POLICY "select_own_security_score" ON public.analytics_security_score FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_security_score" ON public.analytics_security_score;
CREATE POLICY "insert_own_security_score" ON public.analytics_security_score FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_security_score" ON public.analytics_security_score;
CREATE POLICY "delete_own_security_score" ON public.analytics_security_score FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_performance_score (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  score int NOT NULL CHECK (score BETWEEN 0 AND 100),
  breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_performance_score ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_analytics_performance_score_user ON public.analytics_performance_score(user_id, computed_at DESC);
DROP POLICY IF EXISTS "select_own_performance_score" ON public.analytics_performance_score;
CREATE POLICY "select_own_performance_score" ON public.analytics_performance_score FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_performance_score" ON public.analytics_performance_score;
CREATE POLICY "insert_own_performance_score" ON public.analytics_performance_score FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_performance_score" ON public.analytics_performance_score;
CREATE POLICY "delete_own_performance_score" ON public.analytics_performance_score FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_radar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'overall',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_radar ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_radar ON public.analytics_radar(user_id, scope);
CREATE TRIGGER trg_analytics_radar_updated_at BEFORE UPDATE ON public.analytics_radar
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_analytics_radar" ON public.analytics_radar;
CREATE POLICY "select_own_analytics_radar" ON public.analytics_radar FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_analytics_radar" ON public.analytics_radar;
CREATE POLICY "insert_own_analytics_radar" ON public.analytics_radar FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_analytics_radar" ON public.analytics_radar;
CREATE POLICY "update_own_analytics_radar" ON public.analytics_radar FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_analytics_radar" ON public.analytics_radar;
CREATE POLICY "delete_own_analytics_radar" ON public.analytics_radar FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'overall',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_timeline ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_timeline ON public.analytics_timeline(user_id, scope);
CREATE TRIGGER trg_analytics_timeline_updated_at BEFORE UPDATE ON public.analytics_timeline
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_analytics_timeline" ON public.analytics_timeline;
CREATE POLICY "select_own_analytics_timeline" ON public.analytics_timeline FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_analytics_timeline" ON public.analytics_timeline;
CREATE POLICY "insert_own_analytics_timeline" ON public.analytics_timeline FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_analytics_timeline" ON public.analytics_timeline;
CREATE POLICY "update_own_analytics_timeline" ON public.analytics_timeline FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_analytics_timeline" ON public.analytics_timeline;
CREATE POLICY "delete_own_analytics_timeline" ON public.analytics_timeline FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_donut (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'overall',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_donut ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_donut ON public.analytics_donut(user_id, scope);
CREATE TRIGGER trg_analytics_donut_updated_at BEFORE UPDATE ON public.analytics_donut
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_analytics_donut" ON public.analytics_donut;
CREATE POLICY "select_own_analytics_donut" ON public.analytics_donut FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_analytics_donut" ON public.analytics_donut;
CREATE POLICY "insert_own_analytics_donut" ON public.analytics_donut FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_analytics_donut" ON public.analytics_donut;
CREATE POLICY "update_own_analytics_donut" ON public.analytics_donut FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_analytics_donut" ON public.analytics_donut;
CREATE POLICY "delete_own_analytics_donut" ON public.analytics_donut FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_graph_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  graph_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_graph_cache ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_graph_cache ON public.analytics_graph_cache(user_id, graph_key);
CREATE TRIGGER trg_analytics_graph_cache_updated_at BEFORE UPDATE ON public.analytics_graph_cache
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_graph_cache" ON public.analytics_graph_cache;
CREATE POLICY "select_own_graph_cache" ON public.analytics_graph_cache FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_graph_cache" ON public.analytics_graph_cache;
CREATE POLICY "insert_own_graph_cache" ON public.analytics_graph_cache FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_graph_cache" ON public.analytics_graph_cache;
CREATE POLICY "update_own_graph_cache" ON public.analytics_graph_cache FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_graph_cache" ON public.analytics_graph_cache;
CREATE POLICY "delete_own_graph_cache" ON public.analytics_graph_cache FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.analytics_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  cache_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  expires_at timestamptz,
  computed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.analytics_cache ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_analytics_cache ON public.analytics_cache(user_id, cache_key);
CREATE TRIGGER trg_analytics_cache_updated_at BEFORE UPDATE ON public.analytics_cache
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_analytics_cache" ON public.analytics_cache;
CREATE POLICY "select_own_analytics_cache" ON public.analytics_cache FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_analytics_cache" ON public.analytics_cache;
CREATE POLICY "insert_own_analytics_cache" ON public.analytics_cache FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_analytics_cache" ON public.analytics_cache;
CREATE POLICY "update_own_analytics_cache" ON public.analytics_cache FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_analytics_cache" ON public.analytics_cache;
CREATE POLICY "delete_own_analytics_cache" ON public.analytics_cache FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
