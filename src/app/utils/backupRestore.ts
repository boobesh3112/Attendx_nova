/**
 * AttendX Backup & Restore Engine — v2.0
 *
 * Produces a single `.atbx` file containing every localStorage key,
 * with sensitive fields XOR-obfuscated + base64-encoded.
 *
 * File structure:
 *  {
 *    _meta   : { format, version, createdAt, appVersion, checksum, deviceInfo }
 *    user    : { ... }
 *    security: { password_enc, pin_enc, pattern_enc, ... }
 *    students: [ ... ]
 *    faculty : [ ... ]
 *    timetable: { ... }
 *    attendance: { ... }
 *    settings : { ... }
 *    ai       : { ... }
 *    notifications: { ... }
 *    storage  : { ...all remaining keys... }
 *  }
 */

// ─── Constants ────────────────────────────────────────────────────────────────

export const BACKUP_FORMAT  = "attendx-backup" as const;
export const BACKUP_VERSION = "2.0"            as const;
export const APP_VERSION    = "1.0.0"          as const;
export const ATBX_EXT       = ".atbx"          as const;

// Keys whose values are XOR-obfuscated in the backup
const SENSITIVE_KEYS = new Set([
  "user",            // contains password + securityAnswerHash
  "userPin",
  "attendx_pattern",
  "webauthn_credential",
  "wa_credentials",
]);

// Cipher key — consistent across installs so files are restorable anywhere
const CIPHER_KEY = "AttendX-SecureBackup-v2-2026-BoobeshJ";

// ─── Obfuscation helpers ──────────────────────────────────────────────────────

function obfuscate(plain: string): string {
  try {
    let out = "";
    for (let i = 0; i < plain.length; i++) {
      out += String.fromCharCode(plain.charCodeAt(i) ^ CIPHER_KEY.charCodeAt(i % CIPHER_KEY.length));
    }
    return btoa(unescape(encodeURIComponent(out)));
  } catch {
    return btoa(plain); // fallback
  }
}

function deobfuscate(enc: string): string {
  try {
    const raw = decodeURIComponent(escape(atob(enc)));
    let out = "";
    for (let i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw.charCodeAt(i) ^ CIPHER_KEY.charCodeAt(i % CIPHER_KEY.length));
    }
    return out;
  } catch {
    try { return atob(enc); } catch { return enc; } // graceful fallback
  }
}

// ─── Simple checksum (djb2) ───────────────────────────────────────────────────

function checksum(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) ^ s.charCodeAt(i);
    h |= 0;
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BackupMeta {
  format:     typeof BACKUP_FORMAT;
  version:    string;
  createdAt:  string;
  appVersion: string;
  checksum:   string;
  deviceInfo: string;
}

export interface BackupFile {
  _meta:         BackupMeta;
  user:          Record<string, unknown>;
  security:      Record<string, string>;   // all values are obfuscated strings
  students:      unknown[];
  faculty:       unknown[];
  timetable:     Record<string, unknown>;
  attendance:    Record<string, unknown>;
  settings:      Record<string, string>;
  ai:            Record<string, string>;
  notifications: Record<string, string>;
  storage:       Record<string, string>;   // catch-all remaining keys
}

export interface BackupStats {
  studentCount:    number;
  facultyCount:    number;
  attendanceDays:  number;
  timetableSlots:  number;
  fileSizeBytes:   number;
  createdAt:       string;
  appVersion:      string;
}

// ─── localStorage key categories ─────────────────────────────────────────────

const KEY_MAP: Record<string, keyof Omit<BackupFile, "_meta">> = {
  // user
  user:                "user",
  setupData:           "user",
  // security
  userPin:             "security",
  attendx_pattern:     "security",
  webauthn_credential: "security",
  wa_credentials:      "security",
  wa_challenges:       "security",
  pinSkippedOnSetup:   "security",
  legalAcceptedAt:     "security",
  legalAcceptedVersion:"security",
  // students
  students:            "students",
  // faculty
  faculty:             "faculty",
  facultyList:         "faculty",
  // timetable
  custom_timetable:    "timetable",
  // attendance
  attendanceRecords:   "attendance",
  attendx_streak:      "attendance",
  // settings
  theme:               "settings",
  animationLevel:      "settings",
  animationMode:       "settings",
  soundEnabled:        "settings",
  hapticsEnabled:      "settings",
  autoLogoutTimeout:   "settings",
  session:             "settings",
  setupComplete:       "settings",
  // ai
  ai_chat_history:     "ai",
  ai_companion:        "ai",
  companion:           "ai",
  aiPreferences:       "ai",
  // notifications
  notifications_enabled: "notifications",
  fcm_token:           "notifications",
  // premium features
  attendx_badges_seen:    "attendance",
  attendx_favorites:      "user",
  attendx_holidays:       "user",
  attendx_activity_log:   "user",
  attendx_backup_history: "user",
  attendx_backup_reminder:"settings",
  attendx_shake_settings: "settings",
};

// ─── Core: collect all localStorage data ─────────────────────────────────────

function collectAllData(): Omit<BackupFile, "_meta"> {
  const out: Omit<BackupFile, "_meta"> = {
    user: {}, security: {}, students: [], faculty: [],
    timetable: {}, attendance: {}, settings: {}, ai: {},
    notifications: {}, storage: {},
  };

  if (typeof window === "undefined") return out;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const raw = localStorage.getItem(key) ?? "";

    const bucket = KEY_MAP[key];
    const isSecret = SENSITIVE_KEYS.has(key);
    const encoded  = isSecret ? obfuscate(raw) : raw;

    if (!bucket) {
      // Catch-all for any unknown/future keys
      out.storage[key] = encoded;
      continue;
    }

    if (bucket === "user") {
      try {
        const parsed = JSON.parse(raw);
        // Obfuscate the password field inside the user object
        if (parsed && typeof parsed === "object") {
          if (parsed.password) parsed.password = obfuscate(parsed.password);
          if (parsed.securityAnswerHash) parsed.securityAnswerHash = obfuscate(parsed.securityAnswerHash);
        }
        (out.user as Record<string, unknown>)[key] = parsed;
      } catch {
        (out.user as Record<string, unknown>)[key] = encoded;
      }
      continue;
    }

    if (bucket === "students") {
      try { out.students = JSON.parse(raw); } catch { /* skip malformed */ }
      continue;
    }

    if (bucket === "faculty") {
      try {
        const parsed = JSON.parse(raw);
        out.faculty = Array.isArray(parsed) ? parsed : out.faculty;
      } catch { /* skip */ }
      continue;
    }

    if (bucket === "timetable") {
      try { out.timetable[key] = JSON.parse(raw); } catch { out.timetable[key] = raw; }
      continue;
    }

    if (bucket === "attendance") {
      try { out.attendance[key] = JSON.parse(raw); } catch { out.attendance[key] = raw; }
      continue;
    }

    // String buckets: security, settings, ai, notifications
    (out[bucket] as Record<string, string>)[key] = encoded;
  }

  return out;
}

// ─── createBackup ─────────────────────────────────────────────────────────────

export function createBackup(): BackupFile {
  const data = collectAllData();
  const dataStr = JSON.stringify(data);

  const meta: BackupMeta = {
    format:     BACKUP_FORMAT,
    version:    BACKUP_VERSION,
    createdAt:  new Date().toISOString(),
    appVersion: APP_VERSION,
    checksum:   checksum(dataStr),
    deviceInfo: typeof navigator !== "undefined"
      ? `${navigator.platform} / ${navigator.userAgent.split(" ").slice(-2).join(" ")}`
      : "unknown",
  };

  return { _meta: meta, ...data };
}

// ─── downloadBackup ───────────────────────────────────────────────────────────

export function downloadBackup(backup: BackupFile): void {
  const content = JSON.stringify(backup, null, 2);
  const blob = new Blob([content], { type: "application/octet-stream" });
  const url  = URL.createObjectURL(blob);
  const ts   = new Date(backup._meta.createdAt);
  const pad  = (n: number) => String(n).padStart(2, "0");
  const name = `AttendX_Backup_${ts.getFullYear()}-${pad(ts.getMonth()+1)}-${pad(ts.getDate())}_${pad(ts.getHours())}-${pad(ts.getMinutes())}-${pad(ts.getSeconds())}${ATBX_EXT}`;
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ─── parseBackupFile ──────────────────────────────────────────────────────────

export type ParseResult =
  | { ok: true;  backup: BackupFile; stats: BackupStats; sizeBytes: number }
  | { ok: false; error: string };

export function parseBackupFile(content: string): ParseResult {
  let parsed: unknown;
  try { parsed = JSON.parse(content); }
  catch { return { ok: false, error: "File is not valid JSON." }; }

  if (!parsed || typeof parsed !== "object") return { ok: false, error: "Invalid backup structure." };
  const b = parsed as Record<string, unknown>;

  if (!b._meta) return { ok: false, error: "Missing backup metadata. This file may not be an AttendX backup." };
  const meta = b._meta as Record<string, unknown>;
  if (meta.format !== BACKUP_FORMAT) {
    return { ok: false, error: `Unknown format "${meta.format}". Expected "${BACKUP_FORMAT}".` };
  }

  const backup = b as BackupFile;
  const attendanceDays = backup.attendance
    ? Object.keys(backup.attendance.attendanceRecords ?? backup.attendance).length
    : 0;
  const timetableSlots = (() => {
    try {
      const t = backup.timetable?.custom_timetable as any;
      return (t?.periods ?? []).length;
    } catch { return 0; }
  })();

  const stats: BackupStats = {
    studentCount:   Array.isArray(backup.students) ? backup.students.length : 0,
    facultyCount:   Array.isArray(backup.faculty)  ? backup.faculty.length  : 0,
    attendanceDays,
    timetableSlots,
    fileSizeBytes:  new TextEncoder().encode(content).length,
    createdAt:      meta.createdAt as string ?? "",
    appVersion:     meta.appVersion as string ?? "?",
  };

  return { ok: true, backup, stats, sizeBytes: stats.fileSizeBytes };
}

// ─── restoreFromBackup ────────────────────────────────────────────────────────

export type RestoreResult = { ok: boolean; error?: string };

export function restoreFromBackup(backup: BackupFile): RestoreResult {
  try {
    // ── User ──
    if (backup.user) {
      for (const [key, val] of Object.entries(backup.user)) {
        if (val && typeof val === "object") {
          // Deobfuscate fields that were obfuscated
          const obj = { ...(val as Record<string, unknown>) };
          if (obj.password && typeof obj.password === "string") {
            obj.password = deobfuscate(obj.password);
          }
          if (obj.securityAnswerHash && typeof obj.securityAnswerHash === "string") {
            obj.securityAnswerHash = deobfuscate(obj.securityAnswerHash);
          }
          localStorage.setItem(key, JSON.stringify(obj));
        } else if (typeof val === "string") {
          localStorage.setItem(key, SENSITIVE_KEYS.has(key) ? deobfuscate(val) : val);
        }
      }
    }

    // ── Security ──
    if (backup.security) {
      for (const [key, val] of Object.entries(backup.security)) {
        if (typeof val === "string") {
          localStorage.setItem(key, SENSITIVE_KEYS.has(key) ? deobfuscate(val) : val);
        }
      }
    }

    // ── Students ──
    if (Array.isArray(backup.students)) {
      localStorage.setItem("students", JSON.stringify(backup.students));
    }

    // ── Faculty ──
    if (Array.isArray(backup.faculty) && backup.faculty.length > 0) {
      // Try both known keys
      localStorage.setItem("faculty", JSON.stringify(backup.faculty));
      localStorage.setItem("facultyList", JSON.stringify(backup.faculty));
    }

    // ── Timetable ──
    if (backup.timetable) {
      for (const [key, val] of Object.entries(backup.timetable)) {
        localStorage.setItem(key, typeof val === "string" ? val : JSON.stringify(val));
      }
    }

    // ── Attendance ──
    if (backup.attendance) {
      for (const [key, val] of Object.entries(backup.attendance)) {
        localStorage.setItem(key, typeof val === "string" ? val : JSON.stringify(val));
      }
    }

    // ── Settings ──
    if (backup.settings) {
      for (const [key, val] of Object.entries(backup.settings)) {
        // Never restore active session — user must re-login
        if (key === "session") continue;
        localStorage.setItem(key, val);
      }
    }

    // ── AI ──
    if (backup.ai) {
      for (const [key, val] of Object.entries(backup.ai)) {
        localStorage.setItem(key, val);
      }
    }

    // ── Notifications ──
    if (backup.notifications) {
      for (const [key, val] of Object.entries(backup.notifications)) {
        if (key === "fcm_token") continue; // tokens are device-specific
        localStorage.setItem(key, val);
      }
    }

    // ── Catch-all storage ──
    if (backup.storage) {
      for (const [key, val] of Object.entries(backup.storage)) {
        if (key === "session" || key === "fcm_token") continue;
        localStorage.setItem(key, SENSITIVE_KEYS.has(key) ? deobfuscate(val) : val);
      }
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unknown restore error." };
  }
}

// ─── helpers ──────────────────────────────────────────────────────────────────

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatBackupDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium", timeStyle: "short",
    });
  } catch { return iso; }
}
