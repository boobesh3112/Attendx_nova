import { useState, useEffect } from "react";

export type HolidayType = "one-time" | "weekly" | "annual";

export interface Holiday {
  id: string;
  name: string;
  type: HolidayType;
  date?: string;     // "yyyy-MM-dd" for one-time
  weekday?: number;  // 0=Sun...6=Sat for weekly
  month?: number;    // 1-12 for annual
  day?: number;      // 1-31 for annual
  color: string;
  note?: string;
}

const KEY = "attendx_holidays";

function load(): Holiday[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function save(list: Holiday[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("holidays-updated", { detail: list }));
  } catch {}
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function matchesHoliday(h: Holiday, dateStr: string): boolean {
  // parse dateStr without timezone shift
  const [y, m, day] = dateStr.split("-").map(Number);
  const weekday = new Date(y, m - 1, day).getDay();
  if (h.type === "one-time")  return h.date === dateStr;
  if (h.type === "weekly")    return h.weekday === weekday;
  if (h.type === "annual")    return h.month === m && h.day === day;
  return false;
}

export const holidayManager = {
  getAll(): Holiday[] { return load(); },

  add(h: Omit<Holiday, "id">): Holiday {
    const list = load();
    const entry: Holiday = { ...h, id: Date.now().toString() };
    save([...list, entry]);
    return entry;
  },

  update(id: string, updates: Partial<Omit<Holiday, "id">>): void {
    save(load().map(h => h.id === id ? { ...h, ...updates } : h));
  },

  delete(id: string): void {
    save(load().filter(h => h.id !== id));
  },

  isHolidayStr(dateStr: string): Holiday | null {
    return load().find(h => matchesHoliday(h, dateStr)) ?? null;
  },

  getTodayHoliday(): Holiday | null {
    return this.isHolidayStr(todayStr());
  },

  isHoliday(date: Date): Holiday | null {
    const ds = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return this.isHolidayStr(ds);
  },
};

export function useHolidays(): Holiday[] {
  const [list, setList] = useState<Holiday[]>(() => holidayManager.getAll());
  useEffect(() => {
    const handler = (e: Event) => setList((e as CustomEvent<Holiday[]>).detail);
    window.addEventListener("holidays-updated", handler as EventListener);
    return () => window.removeEventListener("holidays-updated", handler as EventListener);
  }, []);
  return list;
}
