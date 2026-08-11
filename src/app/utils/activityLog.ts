import { useState, useEffect } from "react";

export type ActivityType =
  | "attendance_marked"
  | "student_added"
  | "student_removed"
  | "faculty_added"
  | "faculty_removed"
  | "backup_created"
  | "backup_restored"
  | "timetable_updated"
  | "login"
  | "logout"
  | "holiday_added"
  | "semester_ended"
  | "profile_updated";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  detail?: string;
  timestamp: string;
}

const KEY = "attendx_activity_log";
const MAX = 50;

function load(): ActivityEvent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.map((item, idx) => {
      let id = item.id || `${Date.now()}_${idx}`;
      if (seen.has(id)) {
        id = `${id}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
      }
      seen.add(id);
      return { ...item, id };
    });
  } catch { return []; }
}

function save(list: ActivityEvent[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("activity-log-updated", { detail: list }));
  } catch {}
}

export const activityLog = {
  add(type: ActivityType, detail?: string): ActivityEvent {
    const entry: ActivityEvent = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      detail,
      timestamp: new Date().toISOString()
    };
    const trimmed = [entry, ...load()].slice(0, MAX);
    save(trimmed);
    return entry;
  },
  getAll(): ActivityEvent[] { return load(); },
  getRecent(n = 8): ActivityEvent[] { return load().slice(0, n); },
  clear(): void { save([]); },
};

const ICONS: Record<ActivityType, string> = {
  attendance_marked: "✅",
  student_added:     "👤",
  student_removed:   "🗑️",
  faculty_added:     "👨‍🏫",
  faculty_removed:   "🗑️",
  backup_created:    "💾",
  backup_restored:   "🔄",
  timetable_updated: "📅",
  login:             "🔐",
  logout:            "🚪",
  holiday_added:     "🏖️",
  semester_ended:    "🎓",
  profile_updated:   "✏️",
};

const COLORS: Record<ActivityType, string> = {
  attendance_marked: "#4ade80",
  student_added:     "#60a5fa",
  student_removed:   "#f87171",
  faculty_added:     "#a78bfa",
  faculty_removed:   "#f87171",
  backup_created:    "#34d399",
  backup_restored:   "#34d399",
  timetable_updated: "#fbbf24",
  login:             "#60a5fa",
  logout:            "#94a3b8",
  holiday_added:     "#f472b6",
  semester_ended:    "#fbbf24",
  profile_updated:   "#c084fc",
};

const LABELS: Record<ActivityType, string> = {
  attendance_marked: "Attendance marked",
  student_added:     "Student added",
  student_removed:   "Student removed",
  faculty_added:     "Faculty added",
  faculty_removed:   "Faculty removed",
  backup_created:    "Backup created",
  backup_restored:   "Backup restored",
  timetable_updated: "Timetable updated",
  login:             "Logged in",
  logout:            "Logged out",
  holiday_added:     "Holiday added",
  semester_ended:    "Semester ended",
  profile_updated:   "Profile updated",
};

export function getActivityIcon(type: ActivityType): string { return ICONS[type] ?? "•"; }
export function getActivityColor(type: ActivityType): string { return COLORS[type] ?? "#94a3b8"; }
export function getActivityLabel(type: ActivityType): string { return LABELS[type] ?? type; }

export function getRelativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function useActivityLog(n = 8): ActivityEvent[] {
  const [list, setList] = useState<ActivityEvent[]>(() => activityLog.getRecent(n));
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ActivityEvent[]>).detail;
      setList(Array.isArray(detail) ? detail.slice(0, n) : []);
    };
    window.addEventListener("activity-log-updated", handler as EventListener);
    return () => window.removeEventListener("activity-log-updated", handler as EventListener);
  }, [n]);
  return list;
}
