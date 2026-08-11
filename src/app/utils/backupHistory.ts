import { useState, useEffect } from "react";

export type BackupType = "manual" | "automatic";

export interface BackupRecord {
  id: string;
  name: string;
  createdAt: string;   // ISO timestamp
  sizeBytes: number;
  version: string;
  type: BackupType;
  /** base64 data – only kept for the 5 most recent */
  data?: string;
}

export interface BackupReminderSettings {
  interval: "daily" | "weekly" | "monthly" | "never";
  lastBackupAt: string | null;   // ISO timestamp of last backup
  snoozedUntil: string | null;   // ISO timestamp
  dismissed: boolean;
}

const HISTORY_KEY  = "attendx_backup_history";
const REMINDER_KEY = "attendx_backup_reminder";
const MAX_RECORDS  = 20;
const MAX_DATA     = 5;

// ─── History ──────────────────────────────────────────────────────────────────

function loadHistory(): BackupRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function saveHistory(list: BackupRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("backup-history-updated", { detail: list }));
  } catch {}
}

export const backupHistory = {
  getAll(): BackupRecord[] { return loadHistory(); },

  getLatest(): BackupRecord | null {
    const list = loadHistory();
    return list.length > 0 ? list[0] : null;
  },

  add(record: Omit<BackupRecord, "id">): BackupRecord {
    const list = loadHistory();
    const entry: BackupRecord = { ...record, id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}` };
    // Keep only MAX_DATA with embedded data
    let dataCount = 0;
    const trimmed = [entry, ...list]
      .slice(0, MAX_RECORDS)
      .map(r => {
        if (r.data) {
          dataCount++;
          if (dataCount > MAX_DATA) return { ...r, data: undefined };
        }
        return r;
      });
    saveHistory(trimmed);
    return entry;
  },

  rename(id: string, name: string): void {
    saveHistory(loadHistory().map(r => r.id === id ? { ...r, name } : r));
  },

  delete(id: string): void {
    saveHistory(loadHistory().filter(r => r.id !== id));
  },

  clear(): void { saveHistory([]); },
};

// ─── Reminder ─────────────────────────────────────────────────────────────────

const DEFAULT_REMINDER: BackupReminderSettings = {
  interval: "weekly",
  lastBackupAt: null,
  snoozedUntil: null,
  dismissed: false,
};

export function getBackupReminderSettings(): BackupReminderSettings {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    return raw ? { ...DEFAULT_REMINDER, ...JSON.parse(raw) } : DEFAULT_REMINDER;
  } catch { return DEFAULT_REMINDER; }
}

export function setBackupReminderSettings(settings: Partial<BackupReminderSettings>): void {
  const current = getBackupReminderSettings();
  const next = { ...current, ...settings };
  try { localStorage.setItem(REMINDER_KEY, JSON.stringify(next)); } catch {}
}

export function isBackupOverdue(): boolean {
  const s = getBackupReminderSettings();
  if (s.interval === "never") return false;
  if (s.dismissed) return false;
  if (s.snoozedUntil && new Date(s.snoozedUntil) > new Date()) return false;

  const lastAt = s.lastBackupAt ? new Date(s.lastBackupAt) : null;
  if (!lastAt) return true; // no backup ever

  const diffMs = Date.now() - lastAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (s.interval === "daily")   return diffDays >= 1;
  if (s.interval === "weekly")  return diffDays >= 7;
  if (s.interval === "monthly") return diffDays >= 30;
  return false;
}

export function recordBackupDone(): void {
  setBackupReminderSettings({ lastBackupAt: new Date().toISOString(), dismissed: false, snoozedUntil: null });
}

export function snoozeBackupReminder(hours = 24): void {
  const until = new Date(Date.now() + hours * 3600 * 1000).toISOString();
  setBackupReminderSettings({ snoozedUntil: until });
}

export function dismissBackupReminder(): void {
  setBackupReminderSettings({ dismissed: true });
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useBackupHistory(): BackupRecord[] {
  const [list, setList] = useState<BackupRecord[]>(() => backupHistory.getAll());
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<BackupRecord[]>).detail;
      setList(Array.isArray(detail) ? detail : []);
    };
    window.addEventListener("backup-history-updated", handler as EventListener);
    return () => window.removeEventListener("backup-history-updated", handler as EventListener);
  }, []);
  return list;
}
