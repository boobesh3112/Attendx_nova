/**
 * Time formatting utilities for AttendX.
 * All user-visible times are displayed in 12-hour AM/PM format.
 * Times are stored internally as "HH:MM" (24h) strings.
 */

/** Convert "HH:MM" → "h:MM AM/PM" */
export function to12h(time: string): string {
  if (!time || !time.includes(":")) return time;
  const [hStr, mStr] = time.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return time;
  const period = h < 12 ? "AM" : "PM";
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

/** Convert "HH:MM" to total minutes since midnight */
export function toMinutes(time: string): number {
  if (!time) return 0;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Format a Date to 12h string */
export function dateToTime12h(date: Date): string {
  const h = date.getHours();
  const m = date.getMinutes();
  const period = h < 12 ? "AM" : "PM";
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

/** Display range: "9:00 AM – 9:50 AM" */
export function timeRange12h(start: string, end: string): string {
  return `${to12h(start)} – ${to12h(end)}`;
}

/**
 * Break detection.
 * Given two consecutive period end/start times, classify the gap.
 */
export function classifyGap(gapMinutes: number): "short-break" | "lunch" | null {
  if (gapMinutes <= 0) return null;
  if (gapMinutes < 25) return "short-break";
  return "lunch";
}

export interface BreakSlot {
  kind: "short-break" | "lunch";
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

import type { Period } from "./timetable";

/** Return a merged list of periods + auto-detected breaks, sorted by startTime. */
export function withAutoBreaks(periods: Period[]): Array<Period | (BreakSlot & { id: string })> {
  if (periods.length === 0) return [];

  const sorted = [...periods].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const result: Array<Period | (BreakSlot & { id: string })> = [];

  for (let i = 0; i < sorted.length; i++) {
    result.push(sorted[i]);
    if (i < sorted.length - 1) {
      const endMins   = toMinutes(sorted[i].endTime);
      const nextStart = toMinutes(sorted[i + 1].startTime);
      const gap       = nextStart - endMins;
      const kind      = classifyGap(gap);
      if (kind) {
        result.push({
          id:              `break-${i}`,
          kind,
          startTime:       sorted[i].endTime,
          endTime:         sorted[i + 1].startTime,
          durationMinutes: gap,
        });
      }
    }
  }

  return result;
}

/** Validate a list of periods for overlaps and bad times. Returns error string or null. */
export function validatePeriods(periods: Period[]): string | null {
  for (const p of periods) {
    if (toMinutes(p.startTime) >= toMinutes(p.endTime)) {
      return `"${p.subjectName}": end time must be after start time.`;
    }
  }
  const sorted = [...periods].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  for (let i = 0; i < sorted.length - 1; i++) {
    const endA   = toMinutes(sorted[i].endTime);
    const startB = toMinutes(sorted[i + 1].startTime);
    if (endA > startB) {
      return `"${sorted[i].subjectName}" and "${sorted[i + 1].subjectName}" overlap. Please fix the times.`;
    }
  }
  return null;
}

/** Derive college start time (first period's start) */
export function getCollegeStartTime(periods: Period[]): string | null {
  if (!periods.length) return null;
  const sorted = [...periods].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  return sorted[0].startTime;
}

/** Derive college end time (last period's end) */
export function getCollegeEndTime(periods: Period[]): string | null {
  if (!periods.length) return null;
  const sorted = [...periods].sort((a, b) => toMinutes(a.endTime) - toMinutes(b.endTime));
  return sorted[sorted.length - 1].endTime;
}
