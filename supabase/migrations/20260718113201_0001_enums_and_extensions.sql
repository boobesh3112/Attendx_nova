/*
# AttendX — Enum Types & Extensions

1. Overview
   Establishes shared ENUM types and extensions used across the entire AttendX schema.
   All ENUMs are defined up-front so subsequent migrations can reference them.

2. Extensions
   - pgcrypto: provides gen_random_uuid()
   - pg_trgm: trigram-based fuzzy text search (student/faculty name search)
   - btree_gist: composite GiST indexes for scheduling overlap checks

3. Enum Types
   - user_role: admin, faculty, student, viewer
   - attendance_status: present, absent, late, on_duty, leave, holiday
   - attendance_source: manual, qr, biometric, bulk_import
   - period_type: teaching, break, lunch
   - day_type: working_day, government_holiday, custom_holiday, weekend
   - gender_type: male, female, other
   - device_type: mobile, tablet, desktop, web
   - notification_channel: in_app, push, email, sms
   - notification_priority: low, normal, high, critical
   - sync_status: pending, synced, failed, conflict
   - backup_status: queued, running, completed, failed, cancelled
   - backup_type: manual, automatic, scheduled
   - log_level: debug, info, warn, error, fatal
   - theme_mode: light, dark, system
   - security_event: login_success, login_failed, logout, password_change, pin_change, pattern_change, lockout, device_trust_change
   - feature_flag_state: on, off, gradual, admin_only
   - ai_role: user, assistant, system
   - holiday_effect: no_attendance, half_day, full_day_off, optional
   - qr_action: generate, scan, verify, expire
   - streak_type: attendance, subject, consecutive_present, consecutive_absent
   - champion_tier: bronze, silver, gold, platinum
   - widget_size: small, medium, large, xl
*/
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gist;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin','faculty','student','viewer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_status AS ENUM ('present','absent','late','on_duty','leave','holiday');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_source AS ENUM ('manual','qr','biometric','bulk_import');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE period_type AS ENUM ('teaching','break','lunch');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE day_type AS ENUM ('working_day','government_holiday','custom_holiday','weekend');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gender_type AS ENUM ('male','female','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE device_type AS ENUM ('mobile','tablet','desktop','web');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_channel AS ENUM ('in_app','push','email','sms');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_priority AS ENUM ('low','normal','high','critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE sync_status AS ENUM ('pending','synced','failed','conflict');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE backup_status AS ENUM ('queued','running','completed','failed','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE backup_type AS ENUM ('manual','automatic','scheduled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE log_level AS ENUM ('debug','info','warn','error','fatal');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE theme_mode AS ENUM ('light','dark','system');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE security_event AS ENUM ('login_success','login_failed','logout','password_change','pin_change','pattern_change','lockout','device_trust_change');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE feature_flag_state AS ENUM ('on','off','gradual','admin_only');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ai_role AS ENUM ('user','assistant','system');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE holiday_effect AS ENUM ('no_attendance','half_day','full_day_off','optional');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE qr_action AS ENUM ('generate','scan','verify','expire');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE streak_type AS ENUM ('attendance','subject','consecutive_present','consecutive_absent');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE champion_tier AS ENUM ('bronze','silver','gold','platinum');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE widget_size AS ENUM ('small','medium','large','xl');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
