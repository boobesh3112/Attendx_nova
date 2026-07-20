/*
# AttendX — Triggers, Functions, Views, Storage Buckets, Seed Data

1. Triggers / Functions
   - trg_student_attendance_history: on student_attendance UPDATE, insert an
     attendance_history row capturing old/new status.
   - recompute_student_stats(p_student_id): recompute attendance_statistics for
     a student, EXCLUDING holiday dates (joined from holidays table). Updates
     attendance_percentage, best/worst day, current/longest streak.
   - trg_attendance_recompute_stats: after INSERT/UPDATE/DELETE on
     student_attendance, call recompute_student_stats for the affected student.

2. Views
   - v_student_attendance_overview: per-student summary joined with class.
   - v_faculty_attendance_overview: per-faculty summary.
   - v_today_holidays: today's holidays per user.
   - v_active_qr_sessions: currently-valid QR sessions per user.

3. Storage Buckets
   - student-photos, faculty-photos, profile-photos, backup-files, qr-images
   (public read is NOT enabled; uploads scoped to owner via RLS policies on
   storage.objects — owner may read/write their own objects).

4. Seed Data
   - Default app_settings keys.
   - Default AI suggested prompts.
*/
-- Trigger function: log attendance changes to attendance_history
CREATE OR REPLACE FUNCTION public.trg_student_attendance_history_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF (TG_OP = 'UPDATE') AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO public.attendance_history (user_id, student_id, attendance_id, old_status, new_status, changed_by, changed_at, reason)
    VALUES (NEW.user_id, NEW.student_id, NEW.id, OLD.status, NEW.status, auth.uid(), now(), NEW.notes);
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_student_attendance_history ON public.student_attendance;
CREATE TRIGGER trg_student_attendance_history
  AFTER UPDATE ON public.student_attendance
  FOR EACH ROW EXECUTE FUNCTION public.trg_student_attendance_history_fn();

-- Function: recompute a student's attendance statistics, excluding holidays.
CREATE OR REPLACE FUNCTION public.recompute_student_stats(p_student_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_user_id uuid;
  v_total int := 0;
  v_present int := 0;
  v_absent int := 0;
  v_late int := 0;
  v_onduty int := 0;
  v_leave int := 0;
  v_pct numeric(5,2) := 0;
  v_best date;
  v_worst date;
  v_best_pct numeric(5,2);
  v_worst_pct numeric(5,2);
  v_cur_streak int := 0;
  v_long_streak int := 0;
  v_run int := 0;
  v_prev date;
  v_day date;
  v_day_present boolean;
BEGIN
  SELECT user_id INTO v_user_id FROM public.students WHERE id = p_student_id;
  IF v_user_id IS NULL THEN RETURN; END IF;

  -- Aggregate per date: a day counts as present if any attendance row that day is present/late/on_duty.
  -- Days that match a holiday for the user are excluded entirely.
  FOR v_day, v_day_present IN
    SELECT d.dt, COALESCE(BOOL_OR(sa.status IN ('present','late','on_duty')), false)
    FROM public.student_attendance sa
    JOIN (SELECT DISTINCT date FROM public.student_attendance WHERE student_id = p_student_id) d ON d.date = sa.date
    CROSS JOIN LATERAL (SELECT d.date AS dt) d
    WHERE sa.student_id = p_student_id AND sa.date = d.date
    AND NOT EXISTS (
      SELECT 1 FROM public.holidays h
      WHERE h.user_id = v_user_id AND h.date <= d.date AND (h.end_date IS NULL OR h.end_date >= d.date)
    )
    GROUP BY d.dt
    ORDER BY d.dt
  LOOP
    v_total := v_total + 1;
    IF v_day_present THEN v_present := v_present + 1; ELSE v_absent := v_absent + 1; END IF;
    -- streak
    IF v_prev IS NOT NULL AND d.date = v_prev + 1 THEN
      v_run := CASE WHEN v_day_present THEN v_run + 1 ELSE 0 END;
    ELSE
      v_run := CASE WHEN v_day_present THEN 1 ELSE 0 END;
    END IF;
    v_long_streak := GREATEST(v_long_streak, v_run);
    v_cur_streak := v_run;
    v_prev := d.date;
  END LOOP;

  SELECT COUNT(*) INTO v_late FROM public.student_attendance sa
  WHERE sa.student_id = p_student_id AND sa.status = 'late'
  AND NOT EXISTS (SELECT 1 FROM public.holidays h WHERE h.user_id = v_user_id AND h.date = sa.date);
  SELECT COUNT(*) INTO v_onduty FROM public.student_attendance sa
  WHERE sa.student_id = p_student_id AND sa.status = 'on_duty'
  AND NOT EXISTS (SELECT 1 FROM public.holidays h WHERE h.user_id = v_user_id AND h.date = sa.date);
  SELECT COUNT(*) INTO v_leave FROM public.student_attendance sa
  WHERE sa.student_id = p_student_id AND sa.status = 'leave'
  AND NOT EXISTS (SELECT 1 FROM public.holidays h WHERE h.user_id = v_user_id AND h.date = sa.date);

  IF v_total > 0 THEN
    v_pct := ROUND((v_present::numeric / v_total::numeric) * 100, 2);
  END IF;

  -- best/worst day by per-day present percentage (here approximated by day-level present flag)
  SELECT date INTO v_best FROM public.student_attendance sa
  WHERE sa.student_id = p_student_id AND status IN ('present','late','on_duty')
  AND NOT EXISTS (SELECT 1 FROM public.holidays h WHERE h.user_id = v_user_id AND h.date = sa.date)
  ORDER BY date DESC LIMIT 1;
  SELECT date INTO v_worst FROM public.student_attendance sa
  WHERE sa.student_id = p_student_id AND status = 'absent'
  AND NOT EXISTS (SELECT 1 FROM public.holidays h WHERE h.user_id = v_user_id AND h.date = sa.date)
  ORDER BY date DESC LIMIT 1;

  INSERT INTO public.attendance_statistics
    (user_id, student_id, total_days, present_days, absent_days, late_days, on_duty_days, leave_days,
     attendance_percentage, best_attendance_day, worst_attendance_day, current_streak, longest_streak, computed_at, updated_at)
  VALUES (v_user_id, p_student_id, v_total, v_present, v_absent, v_late, v_onduty, v_leave,
    v_pct, v_best, v_worst, v_cur_streak, v_long_streak, now(), now())
  ON CONFLICT (student_id) DO UPDATE SET
    total_days = EXCLUDED.total_days,
    present_days = EXCLUDED.present_days,
    absent_days = EXCLUDED.absent_days,
    late_days = EXCLUDED.late_days,
    on_duty_days = EXCLUDED.on_duty_days,
    leave_days = EXCLUDED.leave_days,
    attendance_percentage = EXCLUDED.attendance_percentage,
    best_attendance_day = EXCLUDED.best_attendance_day,
    worst_attendance_day = EXCLUDED.worst_attendance_day,
    current_streak = EXCLUDED.current_streak,
    longest_streak = EXCLUDED.longest_streak,
    computed_at = now(),
    updated_at = now();
END $$;

CREATE OR REPLACE FUNCTION public.trg_attendance_recompute_stats_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  PERFORM public.recompute_student_stats(COALESCE(NEW.student_id, OLD.student_id));
  RETURN COALESCE(NEW, OLD);
END $$;

DROP TRIGGER IF EXISTS trg_attendance_recompute_stats ON public.student_attendance;
CREATE TRIGGER trg_attendance_recompute_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.student_attendance
  FOR EACH ROW EXECUTE FUNCTION public.trg_attendance_recompute_stats_fn();

-- Views
CREATE OR REPLACE VIEW public.v_student_attendance_overview AS
SELECT
  sa.user_id, sa.student_id, s.name AS student_name, s.roll_number,
  c.name AS class_name, sa.date, sa.status, sa.source
FROM public.student_attendance sa
JOIN public.students s ON s.id = sa.student_id
LEFT JOIN public.classes c ON c.id = sa.class_id;

CREATE OR REPLACE VIEW public.v_faculty_attendance_overview AS
SELECT
  fa.user_id, fa.faculty_id, f.name AS faculty_name, f.employee_code,
  fa.date, fa.status, fa.check_in_time, fa.check_out_time
FROM public.faculty_attendance fa
JOIN public.faculty f ON f.id = fa.faculty_id;

CREATE OR REPLACE VIEW public.v_today_holidays AS
SELECT user_id, name, date, end_date, day_type, is_government
FROM public.holidays
WHERE date <= CURRENT_DATE AND (end_date IS NULL OR end_date >= CURRENT_DATE);

CREATE OR REPLACE VIEW public.v_active_qr_sessions AS
SELECT user_id, id AS qr_session_id, class_id, subject_id, session_token, valid_until
FROM public.qr_sessions
WHERE is_active = true AND valid_until > now();

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES
  ('student-photos','student-photos', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES
  ('faculty-photos','faculty-photos', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES
  ('profile-photos','profile-photos', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES
  ('backup-files','backup-files', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES
  ('qr-images','qr-images', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: owners manage their own objects (path convention: <user_id>/...)
DROP POLICY IF EXISTS "storage_owner_all" ON storage.objects;
CREATE POLICY "storage_owner_all" ON storage.objects
  FOR ALL TO authenticated
  USING (auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (auth.uid()::text = (storage.foldername(name))[1]);

-- Seed: default app settings
INSERT INTO public.app_settings (key, value, description) VALUES
  ('app.name', '"AttendX"'::jsonb, 'Application name'),
  ('app.version', '"1.0.0"'::jsonb, 'Application version'),
  ('attendance.default_status', '"present"'::jsonb, 'Default attendance status when marking'),
  ('attendance.champion_threshold', '95'::jsonb, 'Percentage threshold for champion badge'),
  ('backup.auto_enabled', 'false'::jsonb, 'Automatic backup enabled'),
  ('ai.default_model', '"gpt-4o-mini"'::jsonb, 'Default AI model')
ON CONFLICT (key) DO NOTHING;

-- Seed: default AI suggested prompts (user_id NULL = global)
INSERT INTO public.ai_suggested_prompts (category, prompt, sort_order) VALUES
  ('analytics', 'What is the overall attendance percentage this month?', 1),
  ('analytics', 'Which students have attendance below 75%?', 2),
  ('analytics', 'Show me the best and worst attendance days.', 3),
  ('students', 'List students with the longest current attendance streak.', 1),
  ('faculty', 'Which faculty members have the best attendance this week?', 1),
  ('timetable', 'What is the timetable for CSE-A on Monday?', 1)
ON CONFLICT DO NOTHING;
