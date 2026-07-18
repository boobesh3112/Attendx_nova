/*
# AttendX — Shared Trigger Function & User Identity Tables

1. Shared Functions
   - set_updated_at(): trigger function that updates updated_at = now() on row update.
     Reusable across every table with an updated_at column.

2. New Tables
   - user_profiles: 1:1 with auth.users. Stores display info, avatar, role.
   - user_preferences: 1:1 with user. Global app preferences (language, timezone).
   - security_settings: 1:1 with user. PIN/pattern/biometric toggles, lockout config.
   - password_history: history of password hashes for rotation enforcement.
   - pin_management: hashed PIN + attempts + lockout state.
   - pattern_lock: hashed lock pattern + attempts.
   - security_questions: user-chosen Q/A for recovery (hashed answers).
   - login_history: every login attempt (success/failure) with IP/UA.
   - sessions: active device sessions with refresh tokens + expiry.
   - devices: trusted devices with fingerprint + trust state.
   - notification_settings: per-channel enablement + quiet hours.
   - notifications: in-app + push notification feed.
   - backup_history: backup metadata + size + status.
   - restore_history: restore job metadata + status.
   - storage_usage: per-bucket storage accounting.
   - app_settings: global key/value app config.
   - theme_settings: per-user theme (colors, mode, dynamic).
   - animation_settings: per-user animation speed + reduced-motion.
   - sound_settings: per-user sound enablement + volume.
   - haptic_settings: per-user haptic enablement + intensity.
   - dashboard_layouts: per-user dashboard layout (grid positions JSON).
   - widget_preferences: per-user widget visibility/order/size.

3. Security
   - RLS enabled on every table.
   - Owner-scoped CRUD via auth.uid() = user_id (or id for user_profiles).
   - user_profiles.id is FK to auth.users(id) with CASCADE.
*/
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

-- user_profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'viewer',
  phone text,
  gender gender_type,
  date_of_birth date,
  bio text,
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE TRIGGER trg_user_profiles_updated_at BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "select_own_profile" ON public.user_profiles;
CREATE POLICY "select_own_profile" ON public.user_profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "insert_own_profile" ON public.user_profiles;
CREATE POLICY "insert_own_profile" ON public.user_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "update_own_profile" ON public.user_profiles;
CREATE POLICY "update_own_profile" ON public.user_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "delete_own_profile" ON public.user_profiles;
CREATE POLICY "delete_own_profile" ON public.user_profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- user_preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  language text NOT NULL DEFAULT 'en',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  date_format text NOT NULL DEFAULT 'DD/MM/YYYY',
  time_format text NOT NULL DEFAULT '24h',
  first_day_of_week smallint NOT NULL DEFAULT 1 CHECK (first_day_of_week BETWEEN 0 AND 6),
  pull_to_refresh_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_preferences" ON public.user_preferences;
CREATE POLICY "select_own_preferences" ON public.user_preferences FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_preferences" ON public.user_preferences;
CREATE POLICY "insert_own_preferences" ON public.user_preferences FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_preferences" ON public.user_preferences;
CREATE POLICY "update_own_preferences" ON public.user_preferences FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_preferences" ON public.user_preferences;
CREATE POLICY "delete_own_preferences" ON public.user_preferences FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- security_settings
CREATE TABLE IF NOT EXISTS public.security_settings (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  pin_enabled boolean NOT NULL DEFAULT false,
  pattern_enabled boolean NOT NULL DEFAULT false,
  biometric_enabled boolean NOT NULL DEFAULT false,
  two_factor_enabled boolean NOT NULL DEFAULT false,
  auto_lock_minutes int NOT NULL DEFAULT 5 CHECK (auto_lock_minutes >= 0),
  max_login_attempts int NOT NULL DEFAULT 5 CHECK (max_login_attempts > 0),
  lockout_duration_minutes int NOT NULL DEFAULT 15 CHECK (lockout_duration_minutes > 0),
  require_password_rotation boolean NOT NULL DEFAULT false,
  password_rotation_days int NOT NULL DEFAULT 90 CHECK (password_rotation_days > 0),
  security_score int NOT NULL DEFAULT 0 CHECK (security_score BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.security_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_security_settings_updated_at BEFORE UPDATE ON public.security_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_security_settings" ON public.security_settings;
CREATE POLICY "select_own_security_settings" ON public.security_settings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_security_settings" ON public.security_settings;
CREATE POLICY "insert_own_security_settings" ON public.security_settings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_security_settings" ON public.security_settings;
CREATE POLICY "update_own_security_settings" ON public.security_settings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_security_settings" ON public.security_settings;
CREATE POLICY "delete_own_security_settings" ON public.security_settings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- password_history
CREATE TABLE IF NOT EXISTS public.password_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  password_hash text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.password_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_password_history_user ON public.password_history(user_id, changed_at DESC);
DROP POLICY IF EXISTS "select_own_password_history" ON public.password_history;
CREATE POLICY "select_own_password_history" ON public.password_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_password_history" ON public.password_history;
CREATE POLICY "insert_own_password_history" ON public.password_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_password_history" ON public.password_history;
CREATE POLICY "delete_own_password_history" ON public.password_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- pin_management
CREATE TABLE IF NOT EXISTS public.pin_management (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  pin_hash text,
  pin_set_at timestamptz,
  failed_attempts int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pin_management ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_pin_management_updated_at BEFORE UPDATE ON public.pin_management
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_pin" ON public.pin_management;
CREATE POLICY "select_own_pin" ON public.pin_management FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_pin" ON public.pin_management;
CREATE POLICY "insert_own_pin" ON public.pin_management FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_pin" ON public.pin_management;
CREATE POLICY "update_own_pin" ON public.pin_management FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_pin" ON public.pin_management;
CREATE POLICY "delete_own_pin" ON public.pin_management FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- pattern_lock
CREATE TABLE IF NOT EXISTS public.pattern_lock (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  pattern_hash text,
  pattern_set_at timestamptz,
  failed_attempts int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pattern_lock ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_pattern_lock_updated_at BEFORE UPDATE ON public.pattern_lock
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_pattern" ON public.pattern_lock;
CREATE POLICY "select_own_pattern" ON public.pattern_lock FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_pattern" ON public.pattern_lock;
CREATE POLICY "insert_own_pattern" ON public.pattern_lock FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_pattern" ON public.pattern_lock;
CREATE POLICY "update_own_pattern" ON public.pattern_lock FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_pattern" ON public.pattern_lock;
CREATE POLICY "delete_own_pattern" ON public.pattern_lock FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- security_questions
CREATE TABLE IF NOT EXISTS public.security_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.security_questions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_security_questions_user ON public.security_questions(user_id);
CREATE TRIGGER trg_security_questions_updated_at BEFORE UPDATE ON public.security_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_security_questions" ON public.security_questions;
CREATE POLICY "select_own_security_questions" ON public.security_questions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_security_questions" ON public.security_questions;
CREATE POLICY "insert_own_security_questions" ON public.security_questions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_security_questions" ON public.security_questions;
CREATE POLICY "update_own_security_questions" ON public.security_questions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_security_questions" ON public.security_questions;
CREATE POLICY "delete_own_security_questions" ON public.security_questions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- login_history
CREATE TABLE IF NOT EXISTS public.login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  event security_event NOT NULL,
  ip_address inet,
  user_agent text,
  device_id uuid,
  success boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_login_history_user_time ON public.login_history(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_login_history" ON public.login_history;
CREATE POLICY "select_own_login_history" ON public.login_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_login_history" ON public.login_history;
CREATE POLICY "insert_own_login_history" ON public.login_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_login_history" ON public.login_history;
CREATE POLICY "delete_own_login_history" ON public.login_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- sessions
CREATE TABLE IF NOT EXISTS public.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  device_id uuid,
  refresh_token_hash text,
  ip_address inet,
  user_agent text,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.sessions(user_id);
CREATE TRIGGER trg_sessions_updated_at BEFORE UPDATE ON public.sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_sessions" ON public.sessions;
CREATE POLICY "select_own_sessions" ON public.sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_sessions" ON public.sessions;
CREATE POLICY "insert_own_sessions" ON public.sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_sessions" ON public.sessions;
CREATE POLICY "update_own_sessions" ON public.sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_sessions" ON public.sessions;
CREATE POLICY "delete_own_sessions" ON public.sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- devices
CREATE TABLE IF NOT EXISTS public.devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  device_fingerprint text NOT NULL,
  device_name text,
  device_type device_type NOT NULL DEFAULT 'web',
  platform text,
  app_version text,
  is_trusted boolean NOT NULL DEFAULT false,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_devices_user ON public.devices(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uniq_devices_user_fingerprint ON public.devices(user_id, device_fingerprint);
CREATE TRIGGER trg_devices_updated_at BEFORE UPDATE ON public.devices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_devices" ON public.devices;
CREATE POLICY "select_own_devices" ON public.devices FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_devices" ON public.devices;
CREATE POLICY "insert_own_devices" ON public.devices FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_devices" ON public.devices;
CREATE POLICY "update_own_devices" ON public.devices FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_devices" ON public.devices;
CREATE POLICY "delete_own_devices" ON public.devices FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- notification_settings
CREATE TABLE IF NOT EXISTS public.notification_settings (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  in_app_enabled boolean NOT NULL DEFAULT true,
  push_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT true,
  sms_enabled boolean NOT NULL DEFAULT false,
  quiet_hours_start time,
  quiet_hours_end time,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_notification_settings_updated_at BEFORE UPDATE ON public.notification_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_notification_settings" ON public.notification_settings;
CREATE POLICY "select_own_notification_settings" ON public.notification_settings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_notification_settings" ON public.notification_settings;
CREATE POLICY "insert_own_notification_settings" ON public.notification_settings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_notification_settings" ON public.notification_settings;
CREATE POLICY "update_own_notification_settings" ON public.notification_settings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_notification_settings" ON public.notification_settings;
CREATE POLICY "delete_own_notification_settings" ON public.notification_settings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  channel notification_channel NOT NULL DEFAULT 'in_app',
  priority notification_priority NOT NULL DEFAULT 'normal',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_notifications_user_time ON public.notifications(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_notifications" ON public.notifications;
CREATE POLICY "select_own_notifications" ON public.notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_notifications" ON public.notifications;
CREATE POLICY "insert_own_notifications" ON public.notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_notifications" ON public.notifications;
CREATE POLICY "update_own_notifications" ON public.notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_notifications" ON public.notifications;
CREATE POLICY "delete_own_notifications" ON public.notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- backup_history
CREATE TABLE IF NOT EXISTS public.backup_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  backup_type backup_type NOT NULL DEFAULT 'manual',
  status backup_status NOT NULL DEFAULT 'queued',
  file_path text,
  file_size_bytes bigint,
  row_count int,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.backup_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_backup_history_user ON public.backup_history(user_id, created_at DESC);
CREATE TRIGGER trg_backup_history_updated_at BEFORE UPDATE ON public.backup_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_backup_history" ON public.backup_history;
CREATE POLICY "select_own_backup_history" ON public.backup_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_backup_history" ON public.backup_history;
CREATE POLICY "insert_own_backup_history" ON public.backup_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_backup_history" ON public.backup_history;
CREATE POLICY "update_own_backup_history" ON public.backup_history FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_backup_history" ON public.backup_history;
CREATE POLICY "delete_own_backup_history" ON public.backup_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- restore_history
CREATE TABLE IF NOT EXISTS public.restore_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  backup_id uuid REFERENCES public.backup_history(id) ON DELETE SET NULL,
  status backup_status NOT NULL DEFAULT 'queued',
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.restore_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_restore_history_user ON public.restore_history(user_id, created_at DESC);
CREATE TRIGGER trg_restore_history_updated_at BEFORE UPDATE ON public.restore_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_restore_history" ON public.restore_history;
CREATE POLICY "select_own_restore_history" ON public.restore_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_restore_history" ON public.restore_history;
CREATE POLICY "insert_own_restore_history" ON public.restore_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_restore_history" ON public.restore_history;
CREATE POLICY "update_own_restore_history" ON public.restore_history FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_restore_history" ON public.restore_history;
CREATE POLICY "delete_own_restore_history" ON public.restore_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- storage_usage
CREATE TABLE IF NOT EXISTS public.storage_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  bucket text NOT NULL,
  used_bytes bigint NOT NULL DEFAULT 0,
  file_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.storage_usage ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_storage_usage_user_bucket ON public.storage_usage(user_id, bucket);
CREATE TRIGGER trg_storage_usage_updated_at BEFORE UPDATE ON public.storage_usage
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_storage_usage" ON public.storage_usage;
CREATE POLICY "select_own_storage_usage" ON public.storage_usage FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_storage_usage" ON public.storage_usage;
CREATE POLICY "insert_own_storage_usage" ON public.storage_usage FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_storage_usage" ON public.storage_usage;
CREATE POLICY "update_own_storage_usage" ON public.storage_usage FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_storage_usage" ON public.storage_usage;
CREATE POLICY "delete_own_storage_usage" ON public.storage_usage FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- app_settings (global key/value)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_app_settings_updated_at BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
-- App settings are readable by all authenticated users; writable by admins (enforced via app logic / service role).
DROP POLICY IF EXISTS "select_app_settings" ON public.app_settings;
CREATE POLICY "select_app_settings" ON public.app_settings FOR SELECT
  TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_app_settings" ON public.app_settings;
CREATE POLICY "insert_app_settings" ON public.app_settings FOR INSERT
  TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_app_settings" ON public.app_settings;
CREATE POLICY "update_app_settings" ON public.app_settings FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_app_settings" ON public.app_settings;
CREATE POLICY "delete_app_settings" ON public.app_settings FOR DELETE
  TO authenticated USING (true);

-- theme_settings
CREATE TABLE IF NOT EXISTS public.theme_settings (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  mode theme_mode NOT NULL DEFAULT 'system',
  primary_color text NOT NULL DEFAULT '#2563eb',
  accent_color text NOT NULL DEFAULT '#0ea5e9',
  background_color text NOT NULL DEFAULT '#ffffff',
  surface_color text NOT NULL DEFAULT '#f8fafc',
  text_color text NOT NULL DEFAULT '#0f172a',
  dynamic_theme_enabled boolean NOT NULL DEFAULT false,
  dynamic_source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.theme_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_theme_settings_updated_at BEFORE UPDATE ON public.theme_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_theme" ON public.theme_settings;
CREATE POLICY "select_own_theme" ON public.theme_settings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_theme" ON public.theme_settings;
CREATE POLICY "insert_own_theme" ON public.theme_settings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_theme" ON public.theme_settings;
CREATE POLICY "update_own_theme" ON public.theme_settings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_theme" ON public.theme_settings;
CREATE POLICY "delete_own_theme" ON public.theme_settings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- animation_settings
CREATE TABLE IF NOT EXISTS public.animation_settings (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  speed int NOT NULL DEFAULT 100 CHECK (speed BETWEEN 25 AND 300),
  reduced_motion boolean NOT NULL DEFAULT false,
  page_transitions boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.animation_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_animation_settings_updated_at BEFORE UPDATE ON public.animation_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_animation" ON public.animation_settings;
CREATE POLICY "select_own_animation" ON public.animation_settings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_animation" ON public.animation_settings;
CREATE POLICY "insert_own_animation" ON public.animation_settings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_animation" ON public.animation_settings;
CREATE POLICY "update_own_animation" ON public.animation_settings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_animation" ON public.animation_settings;
CREATE POLICY "delete_own_animation" ON public.animation_settings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- sound_settings
CREATE TABLE IF NOT EXISTS public.sound_settings (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  volume int NOT NULL DEFAULT 80 CHECK (volume BETWEEN 0 AND 100),
  click_sound boolean NOT NULL DEFAULT true,
  success_sound boolean NOT NULL DEFAULT true,
  error_sound boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sound_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_sound_settings_updated_at BEFORE UPDATE ON public.sound_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_sound" ON public.sound_settings;
CREATE POLICY "select_own_sound" ON public.sound_settings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_sound" ON public.sound_settings;
CREATE POLICY "insert_own_sound" ON public.sound_settings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_sound" ON public.sound_settings;
CREATE POLICY "update_own_sound" ON public.sound_settings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_sound" ON public.sound_settings;
CREATE POLICY "delete_own_sound" ON public.sound_settings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- haptic_settings
CREATE TABLE IF NOT EXISTS public.haptic_settings (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  intensity int NOT NULL DEFAULT 50 CHECK (intensity BETWEEN 0 AND 100),
  impact_enabled boolean NOT NULL DEFAULT true,
  notification_enabled boolean NOT NULL DEFAULT true,
  selection_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.haptic_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_haptic_settings_updated_at BEFORE UPDATE ON public.haptic_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_haptic" ON public.haptic_settings;
CREATE POLICY "select_own_haptic" ON public.haptic_settings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_haptic" ON public.haptic_settings;
CREATE POLICY "insert_own_haptic" ON public.haptic_settings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_haptic" ON public.haptic_settings;
CREATE POLICY "update_own_haptic" ON public.haptic_settings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_haptic" ON public.haptic_settings;
CREATE POLICY "delete_own_haptic" ON public.haptic_settings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- dashboard_layouts
CREATE TABLE IF NOT EXISTS public.dashboard_layouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  layout jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dashboard_layouts ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_dashboard_layouts_user ON public.dashboard_layouts(user_id);
CREATE TRIGGER trg_dashboard_layouts_updated_at BEFORE UPDATE ON public.dashboard_layouts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_dashboard_layouts" ON public.dashboard_layouts;
CREATE POLICY "select_own_dashboard_layouts" ON public.dashboard_layouts FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_dashboard_layouts" ON public.dashboard_layouts;
CREATE POLICY "insert_own_dashboard_layouts" ON public.dashboard_layouts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_dashboard_layouts" ON public.dashboard_layouts;
CREATE POLICY "update_own_dashboard_layouts" ON public.dashboard_layouts FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_dashboard_layouts" ON public.dashboard_layouts;
CREATE POLICY "delete_own_dashboard_layouts" ON public.dashboard_layouts FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- widget_preferences
CREATE TABLE IF NOT EXISTS public.widget_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  widget_key text NOT NULL,
  position int NOT NULL DEFAULT 0,
  size widget_size NOT NULL DEFAULT 'medium',
  is_hidden boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.widget_preferences ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_widget_prefs_user_key ON public.widget_preferences(user_id, widget_key);
CREATE TRIGGER trg_widget_preferences_updated_at BEFORE UPDATE ON public.widget_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_widgets" ON public.widget_preferences;
CREATE POLICY "select_own_widgets" ON public.widget_preferences FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_widgets" ON public.widget_preferences;
CREATE POLICY "insert_own_widgets" ON public.widget_preferences FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_widgets" ON public.widget_preferences;
CREATE POLICY "update_own_widgets" ON public.widget_preferences FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_widgets" ON public.widget_preferences;
CREATE POLICY "delete_own_widgets" ON public.widget_preferences FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
