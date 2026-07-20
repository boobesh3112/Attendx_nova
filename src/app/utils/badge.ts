import { useState, useEffect } from "react";

export type BadgeTier = "bronze" | "silver" | "gold" | "platinum";

export interface BadgeInfo {
  tier: BadgeTier;
  label: string;
  minPct: number;
  color: string;
  glow: string;
  emoji: string;
  description: string;
}

export const BADGE_TIERS: BadgeInfo[] = [
  { tier: "platinum", label: "Platinum Champion", minPct: 96, color: "#e2e8f0", glow: "rgba(226,232,240,0.5)", emoji: "💎", description: "Extraordinary attendance record" },
  { tier: "gold",     label: "Gold Champion",     minPct: 90, color: "#fbbf24", glow: "rgba(251,191,36,0.5)",  emoji: "🥇", description: "Excellent attendance record" },
  { tier: "silver",   label: "Silver Champion",   minPct: 85, color: "#94a3b8", glow: "rgba(148,163,184,0.5)", emoji: "🥈", description: "Great attendance record" },
  { tier: "bronze",   label: "Bronze Champion",   minPct: 75, color: "#cd7f32", glow: "rgba(205,127,50,0.5)",  emoji: "🥉", description: "Good attendance record" },
];

export function getBadge(pct: number): BadgeInfo | null {
  return BADGE_TIERS.find(b => pct >= b.minPct) ?? null;
}

export function getStudentAttendancePct(studentId: string, allAttendance: Record<string, any>): number {
  let p = 0, t = 0;
  Object.values(allAttendance).forEach((d: any) => {
    if (Array.isArray(d?.records)) {
      const r = d.records.find((rec: any) => rec.studentId === studentId);
      if (r) { t++; if (r.status === "present" || r.status === "onduty") p++; }
    }
  });
  return t > 0 ? Math.round((p / t) * 100) : 0;
}

export interface StudentBadgeEntry {
  student: any;
  pct: number;
  badge: BadgeInfo | null;
}

export function getTopStudents(students: any[], allAttendance: Record<string, any>): StudentBadgeEntry[] {
  return students
    .map(s => ({
      student: s,
      pct: getStudentAttendancePct(s.id, allAttendance),
      badge: null as BadgeInfo | null,
    }))
    .map(item => ({ ...item, badge: getBadge(item.pct) }))
    .filter(item => item.badge !== null)
    .sort((a, b) => b.pct - a.pct);
}

// Track which badges have been "seen" so we can animate unlock once
const SEEN_KEY = "attendx_badges_seen";

function loadSeen(): Record<string, BadgeTier> {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); } catch { return {}; }
}

export function isBadgeNew(studentId: string, tier: BadgeTier): boolean {
  const seen = loadSeen();
  const TIERS_ORDER: BadgeTier[] = ["bronze", "silver", "gold", "platinum"];
  const seenTier = seen[studentId];
  if (!seenTier) return true;
  return TIERS_ORDER.indexOf(tier) > TIERS_ORDER.indexOf(seenTier);
}

export function markBadgeSeen(studentId: string, tier: BadgeTier): void {
  const seen = loadSeen();
  seen[studentId] = tier;
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch {}
}

// Reactive hook for badge data
export function useBadgeLeaderboard(students: any[], attendanceData: Record<string, any>): StudentBadgeEntry[] {
  const [entries, setEntries] = useState<StudentBadgeEntry[]>(() =>
    getTopStudents(students, attendanceData)
  );

  useEffect(() => {
    setEntries(getTopStudents(students, attendanceData));
  }, [students, attendanceData]);

  return entries;
}
