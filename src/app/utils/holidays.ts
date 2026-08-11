import { useState, useEffect } from "react";

export type HolidayType = "one-time" | "weekly" | "annual" | "range";
export type HolidayCategory = "government" | "academic" | "custom" | "festival";

export interface Holiday {
  id: string;
  name: string;
  type: HolidayType;
  category?: HolidayCategory;
  date?: string;       // "yyyy-MM-dd" for one-time or range start
  endDate?: string;    // "yyyy-MM-dd" for multi-day range
  weekday?: number;    // 0=Sun...6=Sat for weekly
  month?: number;      // 1-12 for annual
  day?: number;        // 1-31 for annual
  color: string;
  note?: string;
  isGovernment?: boolean;
}

const KEY = "attendx_holidays";

// Official Tamil Nadu & National Government / Academic Holidays
export const DEFAULT_GOVT_HOLIDAYS: Omit<Holiday, "id">[] = [
  { name: "New Year's Day", type: "annual", month: 1, day: 1, color: "#3b82f6", category: "government", isGovernment: true, note: "National Holiday" },
  { name: "Bhogi Festival", type: "annual", month: 1, day: 14, color: "#f59e0b", category: "festival", isGovernment: true, note: "Tamil Nadu Harvest Festival" },
  { name: "Pongal / Thai Pongal", type: "annual", month: 1, day: 15, color: "#f59e0b", category: "festival", isGovernment: true, note: "Tamil Nadu Major Festival" },
  { name: "Thiruvalluvar Day", type: "annual", month: 1, day: 16, color: "#ec4899", category: "government", isGovernment: true, note: "State Holiday" },
  { name: "Uzhavar Thirunal", type: "annual", month: 1, day: 17, color: "#10b981", category: "government", isGovernment: true, note: "Farmers' Day" },
  { name: "Republic Day", type: "annual", month: 1, day: 26, color: "#3b82f6", category: "government", isGovernment: true, note: "National Holiday" },
  { name: "Tamil New Year / Puthandu", type: "annual", month: 4, day: 14, color: "#8b5cf6", category: "government", isGovernment: true, note: "Tamil New Year & Ambedkar Jayanti" },
  { name: "May Day / Labor Day", type: "annual", month: 5, day: 1, color: "#ef4444", category: "government", isGovernment: true, note: "International Workers' Day" },
  { name: "Independence Day", type: "annual", month: 8, day: 15, color: "#10b981", category: "government", isGovernment: true, note: "National Holiday" },
  { name: "Vinayakar Chathurthi", type: "annual", month: 9, day: 7, color: "#f59e0b", category: "festival", isGovernment: true, note: "Ganesh Chaturthi" },
  { name: "Gandhi Jayanti", type: "annual", month: 10, day: 2, color: "#06b6d4", category: "government", isGovernment: true, note: "National Holiday" },
  { name: "Ayudha Pooja", type: "annual", month: 10, day: 11, color: "#ec4899", category: "festival", isGovernment: true, note: "Vijayadasami Eve" },
  { name: "Vijaya Dasami", type: "annual", month: 10, day: 12, color: "#8b5cf6", category: "festival", isGovernment: true, note: "Dussehra" },
  { name: "Deepavali", type: "annual", month: 10, day: 31, color: "#f59e0b", category: "festival", isGovernment: true, note: "Festival of Lights" },
  { name: "Christmas Day", type: "annual", month: 12, day: 25, color: "#ef4444", category: "festival", isGovernment: true, note: "Christian Festival" },
  { name: "Sunday Holiday", type: "weekly", weekday: 0, color: "#6b7280", category: "academic", isGovernment: false, note: "Weekly Off" },
];

function load(): Holiday[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      // Seed default government holidays
      const seeded: Holiday[] = DEFAULT_GOVT_HOLIDAYS.map((h, i) => ({
        ...h,
        id: `govt_def_${i + 1}`,
      }));
      localStorage.setItem(KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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
  if (!dateStr) return false;
  const [y, m, day] = dateStr.split("-").map(Number);
  const weekday = new Date(y, m - 1, day).getDay();

  if (h.type === "one-time") return h.date === dateStr;
  if (h.type === "weekly") return h.weekday === weekday;
  if (h.type === "annual") return h.month === m && h.day === day;
  if (h.type === "range") {
    if (!h.date) return false;
    const end = h.endDate || h.date;
    return dateStr >= h.date && dateStr <= end;
  }
  return false;
}

export const holidayManager = {
  getAll(): Holiday[] {
    return load();
  },

  add(h: Omit<Holiday, "id">): Holiday {
    const list = load();
    const entry: Holiday = {
      ...h,
      id: `hol_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    save([...list, entry]);
    return entry;
  },

  update(id: string, updates: Partial<Omit<Holiday, "id">>): void {
    save(load().map((h) => (h.id === id ? { ...h, ...updates } : h)));
  },

  delete(id: string): void {
    save(load().filter((h) => h.id !== id));
  },

  resetToDefaults(): Holiday[] {
    const seeded: Holiday[] = DEFAULT_GOVT_HOLIDAYS.map((h, i) => ({
      ...h,
      id: `govt_def_${i + 1}`,
    }));
    save(seeded);
    return seeded;
  },

  isHolidayStr(dateStr: string): Holiday | null {
    return load().find((h) => matchesHoliday(h, dateStr)) ?? null;
  },

  getTodayHoliday(): Holiday | null {
    return this.isHolidayStr(todayStr());
  },

  isHoliday(date: Date): Holiday | null {
    const ds = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return this.isHolidayStr(ds);
  },

  getHolidaysForMonth(year: number, month1Indexed: number): Holiday[] {
    const holidays = load();
    const prefix = `${year}-${String(month1Indexed).padStart(2, "0")}`;
    return holidays.filter((h) => {
      if (h.type === "annual") return h.month === month1Indexed;
      if (h.type === "one-time") return h.date?.startsWith(prefix);
      if (h.type === "range") {
        if (!h.date) return false;
        const [sy, sm] = h.date.split("-").map(Number);
        const [ey, em] = (h.endDate || h.date).split("-").map(Number);
        return (year >= sy && year <= ey) && (month1Indexed >= sm && month1Indexed <= em);
      }
      if (h.type === "weekly") return true;
      return false;
    });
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
