/*
# AttendX — AI, QR, Network, Backup Files, Developer Console

1. New Tables
   - ai_chat_sessions, ai_chat_history, ai_preferences, ai_context, ai_suggested_prompts
   - qr_sessions, qr_attendance, qr_logs
   - network_status, online_offline_history, sync_logs, sync_queue, api_logs
   - backup_files, scheduled_backups
   - debug_logs, network_logs, error_logs, performance_logs, feature_flags, cache_info

2. Security
   - All tables owner-scoped via user_id with auth.uid() RLS.
*/
CREATE TABLE IF NOT EXISTS public.ai_chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New Chat',
  summary text,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_ai_chat_sessions_user ON public.ai_chat_sessions(user_id, created_at DESC);
CREATE TRIGGER trg_ai_chat_sessions_updated_at BEFORE UPDATE ON public.ai_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_ai_chat_sessions" ON public.ai_chat_sessions;
CREATE POLICY "select_own_ai_chat_sessions" ON public.ai_chat_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_ai_chat_sessions" ON public.ai_chat_sessions;
CREATE POLICY "insert_own_ai_chat_sessions" ON public.ai_chat_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_ai_chat_sessions" ON public.ai_chat_sessions;
CREATE POLICY "update_own_ai_chat_sessions" ON public.ai_chat_sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_ai_chat_sessions" ON public.ai_chat_sessions;
CREATE POLICY "delete_own_ai_chat_sessions" ON public.ai_chat_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.ai_chat_sessions(id) ON DELETE CASCADE,
  role ai_role NOT NULL,
  content text NOT NULL,
  tokens int,
  model text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_chat_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_ai_chat_history_session ON public.ai_chat_history(session_id, created_at);
DROP POLICY IF EXISTS "select_own_ai_chat_history" ON public.ai_chat_history;
CREATE POLICY "select_own_ai_chat_history" ON public.ai_chat_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_ai_chat_history" ON public.ai_chat_history;
CREATE POLICY "insert_own_ai_chat_history" ON public.ai_chat_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_ai_chat_history" ON public.ai_chat_history;
CREATE POLICY "update_own_ai_chat_history" ON public.ai_chat_history FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_ai_chat_history" ON public.ai_chat_history;
CREATE POLICY "delete_own_ai_chat_history" ON public.ai_chat_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  model text NOT NULL DEFAULT 'gpt-4o-mini',
  temperature numeric(3,2) NOT NULL DEFAULT 0.7 CHECK (temperature BETWEEN 0 AND 2),
  system_prompt text,
  max_tokens int NOT NULL DEFAULT 1024 CHECK (max_tokens > 0),
  enable_context boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_preferences ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_ai_preferences_updated_at BEFORE UPDATE ON public.ai_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_ai_preferences" ON public.ai_preferences;
CREATE POLICY "select_own_ai_preferences" ON public.ai_preferences FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_ai_preferences" ON public.ai_preferences;
CREATE POLICY "insert_own_ai_preferences" ON public.ai_preferences FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_ai_preferences" ON public.ai_preferences;
CREATE POLICY "update_own_ai_preferences" ON public.ai_preferences FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_ai_preferences" ON public.ai_preferences;
CREATE POLICY "delete_own_ai_preferences" ON public.ai_preferences FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_context (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.ai_chat_sessions(id) ON DELETE CASCADE,
  context_type text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_context ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_ai_context_session ON public.ai_context(session_id);
CREATE TRIGGER trg_ai_context_updated_at BEFORE UPDATE ON public.ai_context
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_ai_context" ON public.ai_context;
CREATE POLICY "select_own_ai_context" ON public.ai_context FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_ai_context" ON public.ai_context;
CREATE POLICY "insert_own_ai_context" ON public.ai_context FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_ai_context" ON public.ai_context;
CREATE POLICY "update_own_ai_context" ON public.ai_context FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_ai_context" ON public.ai_context;
CREATE POLICY "delete_own_ai_context" ON public.ai_context FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_suggested_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  category text NOT NULL,
  prompt text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_suggested_prompts ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_ai_suggested_prompts_category ON public.ai_suggested_prompts(category, sort_order);
CREATE TRIGGER trg_ai_suggested_prompts_updated_at BEFORE UPDATE ON public.ai_suggested_prompts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_ai_suggested_prompts" ON public.ai_suggested_prompts;
CREATE POLICY "select_own_ai_suggested_prompts" ON public.ai_suggested_prompts FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "insert_own_ai_suggested_prompts" ON public.ai_suggested_prompts;
CREATE POLICY "insert_own_ai_suggested_prompts" ON public.ai_suggested_prompts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "update_own_ai_suggested_prompts" ON public.ai_suggested_prompts;
CREATE POLICY "update_own_ai_suggested_prompts" ON public.ai_suggested_prompts FOR UPDATE
  TO authenticated USING (auth.uid() = user_id OR user_id IS NULL) WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "delete_own_ai_suggested_prompts" ON public.ai_suggested_prompts;
CREATE POLICY "delete_own_ai_suggested_prompts" ON public.ai_suggested_prompts FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

CREATE TABLE IF NOT EXISTS public.qr_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  period_id uuid REFERENCES public.periods(id) ON DELETE SET NULL,
  session_token text NOT NULL,
  qr_image_path text,
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.qr_sessions ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_qr_sessions_token ON public.qr_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_qr_sessions_user ON public.qr_sessions(user_id, valid_until);
CREATE TRIGGER trg_qr_sessions_updated_at BEFORE UPDATE ON public.qr_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_qr_sessions" ON public.qr_sessions;
CREATE POLICY "select_own_qr_sessions" ON public.qr_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_qr_sessions" ON public.qr_sessions;
CREATE POLICY "insert_own_qr_sessions" ON public.qr_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_qr_sessions" ON public.qr_sessions;
CREATE POLICY "update_own_qr_sessions" ON public.qr_sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_qr_sessions" ON public.qr_sessions;
CREATE POLICY "delete_own_qr_sessions" ON public.qr_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.qr_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  qr_session_id uuid NOT NULL REFERENCES public.qr_sessions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  scanned_at timestamptz NOT NULL DEFAULT now(),
  status attendance_status NOT NULL DEFAULT 'present',
  device_info jsonb NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.qr_attendance ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_qr_attendance ON public.qr_attendance(qr_session_id, student_id);
CREATE INDEX IF NOT EXISTS idx_qr_attendance_session ON public.qr_attendance(qr_session_id, scanned_at);
DROP POLICY IF EXISTS "select_own_qr_attendance" ON public.qr_attendance;
CREATE POLICY "select_own_qr_attendance" ON public.qr_attendance FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_qr_attendance" ON public.qr_attendance;
CREATE POLICY "insert_own_qr_attendance" ON public.qr_attendance FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_qr_attendance" ON public.qr_attendance;
CREATE POLICY "delete_own_qr_attendance" ON public.qr_attendance FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.qr_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  qr_session_id uuid REFERENCES public.qr_sessions(id) ON DELETE SET NULL,
  action qr_action NOT NULL,
  actor uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.qr_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_qr_logs_session ON public.qr_logs(qr_session_id, created_at);
DROP POLICY IF EXISTS "select_own_qr_logs" ON public.qr_logs;
CREATE POLICY "select_own_qr_logs" ON public.qr_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_qr_logs" ON public.qr_logs;
CREATE POLICY "insert_own_qr_logs" ON public.qr_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_qr_logs" ON public.qr_logs;
CREATE POLICY "delete_own_qr_logs" ON public.qr_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.network_status (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  is_online boolean NOT NULL DEFAULT true,
  connection_type text,
  latency_ms int,
  last_checked_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.network_status ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_network_status_updated_at BEFORE UPDATE ON public.network_status
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_network_status" ON public.network_status;
CREATE POLICY "select_own_network_status" ON public.network_status FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_network_status" ON public.network_status;
CREATE POLICY "insert_own_network_status" ON public.network_status FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_network_status" ON public.network_status;
CREATE POLICY "update_own_network_status" ON public.network_status FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_network_status" ON public.network_status;
CREATE POLICY "delete_own_network_status" ON public.network_status FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.online_offline_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  is_online boolean NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  reason text
);
ALTER TABLE public.online_offline_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_online_offline_history_user ON public.online_offline_history(user_id, changed_at DESC);
DROP POLICY IF EXISTS "select_own_online_offline_history" ON public.online_offline_history;
CREATE POLICY "select_own_online_offline_history" ON public.online_offline_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_online_offline_history" ON public.online_offline_history;
CREATE POLICY "insert_own_online_offline_history" ON public.online_offline_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_online_offline_history" ON public.online_offline_history;
CREATE POLICY "delete_own_online_offline_history" ON public.online_offline_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  entity text NOT NULL,
  entity_id uuid,
  operation text NOT NULL CHECK (operation IN ('insert','update','delete')),
  status sync_status NOT NULL DEFAULT 'pending',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_message text,
  synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sync_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_sync_logs_user_status ON public.sync_logs(user_id, status, created_at);
DROP POLICY IF EXISTS "select_own_sync_logs" ON public.sync_logs;
CREATE POLICY "select_own_sync_logs" ON public.sync_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_sync_logs" ON public.sync_logs;
CREATE POLICY "insert_own_sync_logs" ON public.sync_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_sync_logs" ON public.sync_logs;
CREATE POLICY "update_own_sync_logs" ON public.sync_logs FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_sync_logs" ON public.sync_logs;
CREATE POLICY "delete_own_sync_logs" ON public.sync_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.sync_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  entity text NOT NULL,
  entity_id uuid,
  operation text NOT NULL CHECK (operation IN ('insert','update','delete')),
  status sync_status NOT NULL DEFAULT 'pending',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  attempts int NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sync_queue ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_sync_queue_pending ON public.sync_queue(user_id, status, next_attempt_at);
CREATE TRIGGER trg_sync_queue_updated_at BEFORE UPDATE ON public.sync_queue
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_sync_queue" ON public.sync_queue;
CREATE POLICY "select_own_sync_queue" ON public.sync_queue FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_sync_queue" ON public.sync_queue;
CREATE POLICY "insert_own_sync_queue" ON public.sync_queue FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_sync_queue" ON public.sync_queue;
CREATE POLICY "update_own_sync_queue" ON public.sync_queue FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_sync_queue" ON public.sync_queue;
CREATE POLICY "delete_own_sync_queue" ON public.sync_queue FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.api_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  method text NOT NULL,
  status_code int,
  duration_ms int,
  request_payload jsonb,
  response_payload jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.api_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_api_logs_user_time ON public.api_logs(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_api_logs" ON public.api_logs;
CREATE POLICY "select_own_api_logs" ON public.api_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_api_logs" ON public.api_logs;
CREATE POLICY "insert_own_api_logs" ON public.api_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_api_logs" ON public.api_logs;
CREATE POLICY "delete_own_api_logs" ON public.api_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.backup_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  backup_history_id uuid REFERENCES public.backup_history(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  file_name text NOT NULL,
  file_size_bytes bigint NOT NULL DEFAULT 0,
  checksum text,
  is_encrypted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.backup_files ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_backup_files_user ON public.backup_files(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_backup_files" ON public.backup_files;
CREATE POLICY "select_own_backup_files" ON public.backup_files FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_backup_files" ON public.backup_files;
CREATE POLICY "insert_own_backup_files" ON public.backup_files FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_backup_files" ON public.backup_files;
CREATE POLICY "delete_own_backup_files" ON public.backup_files FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.scheduled_backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  cron_expression text NOT NULL,
  backup_type backup_type NOT NULL DEFAULT 'scheduled',
  is_enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  next_run_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.scheduled_backups ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_scheduled_backups_next_run ON public.scheduled_backups(is_enabled, next_run_at);
CREATE TRIGGER trg_scheduled_backups_updated_at BEFORE UPDATE ON public.scheduled_backups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_scheduled_backups" ON public.scheduled_backups;
CREATE POLICY "select_own_scheduled_backups" ON public.scheduled_backups FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_scheduled_backups" ON public.scheduled_backups;
CREATE POLICY "insert_own_scheduled_backups" ON public.scheduled_backups FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_scheduled_backups" ON public.scheduled_backups;
CREATE POLICY "update_own_scheduled_backups" ON public.scheduled_backups FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_scheduled_backups" ON public.scheduled_backups;
CREATE POLICY "delete_own_scheduled_backups" ON public.scheduled_backups FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.debug_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  level log_level NOT NULL DEFAULT 'debug',
  message text NOT NULL,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  source text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.debug_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_debug_logs_user_time ON public.debug_logs(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_debug_logs" ON public.debug_logs;
CREATE POLICY "select_own_debug_logs" ON public.debug_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_debug_logs" ON public.debug_logs;
CREATE POLICY "insert_own_debug_logs" ON public.debug_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_debug_logs" ON public.debug_logs;
CREATE POLICY "delete_own_debug_logs" ON public.debug_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.network_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  request_url text NOT NULL,
  method text,
  status_code int,
  duration_ms int,
  request_headers jsonb,
  response_headers jsonb,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.network_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_network_logs_user_time ON public.network_logs(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_network_logs" ON public.network_logs;
CREATE POLICY "select_own_network_logs" ON public.network_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_network_logs" ON public.network_logs;
CREATE POLICY "insert_own_network_logs" ON public.network_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_network_logs" ON public.network_logs;
CREATE POLICY "delete_own_network_logs" ON public.network_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  level log_level NOT NULL DEFAULT 'error',
  error_message text NOT NULL,
  stack_trace text,
  component text,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_error_logs_user_time ON public.error_logs(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_error_logs" ON public.error_logs;
CREATE POLICY "select_own_error_logs" ON public.error_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_error_logs" ON public.error_logs;
CREATE POLICY "insert_own_error_logs" ON public.error_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_error_logs" ON public.error_logs;
CREATE POLICY "delete_own_error_logs" ON public.error_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.performance_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  metric text NOT NULL,
  value numeric NOT NULL,
  unit text,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.performance_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_performance_logs_user_time ON public.performance_logs(user_id, created_at DESC);
DROP POLICY IF EXISTS "select_own_performance_logs" ON public.performance_logs;
CREATE POLICY "select_own_performance_logs" ON public.performance_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_performance_logs" ON public.performance_logs;
CREATE POLICY "insert_own_performance_logs" ON public.performance_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_performance_logs" ON public.performance_logs;
CREATE POLICY "delete_own_performance_logs" ON public.performance_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  key text NOT NULL,
  state feature_flag_state NOT NULL DEFAULT 'off',
  description text,
  rollout_percentage int NOT NULL DEFAULT 0 CHECK (rollout_percentage BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_feature_flags_user_key ON public.feature_flags(COALESCE(user_id, '00000000-0000-0000-0000-000000000000'::uuid), key);
CREATE TRIGGER trg_feature_flags_updated_at BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_feature_flags" ON public.feature_flags;
CREATE POLICY "select_own_feature_flags" ON public.feature_flags FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "insert_own_feature_flags" ON public.feature_flags;
CREATE POLICY "insert_own_feature_flags" ON public.feature_flags FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "update_own_feature_flags" ON public.feature_flags;
CREATE POLICY "update_own_feature_flags" ON public.feature_flags FOR UPDATE
  TO authenticated USING (auth.uid() = user_id OR user_id IS NULL) WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "delete_own_feature_flags" ON public.feature_flags;
CREATE POLICY "delete_own_feature_flags" ON public.feature_flags FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

CREATE TABLE IF NOT EXISTS public.cache_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  cache_key text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  entry_count int NOT NULL DEFAULT 0,
  hits bigint NOT NULL DEFAULT 0,
  misses bigint NOT NULL DEFAULT 0,
  last_accessed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cache_info ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_cache_info_user_key ON public.cache_info(user_id, cache_key);
CREATE TRIGGER trg_cache_info_updated_at BEFORE UPDATE ON public.cache_info
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "select_own_cache_info" ON public.cache_info;
CREATE POLICY "select_own_cache_info" ON public.cache_info FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_cache_info" ON public.cache_info;
CREATE POLICY "insert_own_cache_info" ON public.cache_info FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_cache_info" ON public.cache_info;
CREATE POLICY "update_own_cache_info" ON public.cache_info FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_cache_info" ON public.cache_info;
CREATE POLICY "delete_own_cache_info" ON public.cache_info FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
