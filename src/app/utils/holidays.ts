import { useState, useEffect, useCallback } from "react";
import { getDefaultHolidaysForYear } from "../data/defaultHolidays";

export type HolidayType = "PUBLIC_HOLIDAY" | "STATE_HOLIDAY" | "FESTIVAL" | "CUSTOM" | "WEEKLY_OFF";

export interface NormalizedHoliday {
  id: string;
  date: string; // "YYYY-MM-DD"
  endDate?: string;
  name: string;
  localName?: string;
  type: HolidayType;
  country: string; // "IN"
  state: string; // "TN" | "ALL" | "CUSTOM"
  isHoliday: boolean;
  color: string;
  note?: string;
  isCustom?: boolean;
}

export interface HolidayFetchResult {
  year: number;
  country: string;
  state: string;
  fetchedAt: string;
  status: "live" | "cached" | "offline_cache" | "failed";
  holidays: NormalizedHoliday[];
  error?: string;
}

const CUSTOM_HOLIDAYS_KEY = "attendx_custom_holidays";
const DELETED_HOLIDAYS_KEY = "attendx_deleted_holidays";
const CACHE_PREFIX = "attendx_holidays_cache";

function loadDeletedHolidayIds(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_HOLIDAYS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDeletedHolidayIds(list: string[]): void {
  try {
    localStorage.setItem(DELETED_HOLIDAYS_KEY, JSON.stringify(list));
  } catch {}
}

function getCacheKey(country: string, state: string, year: number): string {
  return `${CACHE_PREFIX}_${country}-${state}-${year}`;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function loadCustomHolidays(): NormalizedHoliday[] {
  try {
    const raw = localStorage.getItem(CUSTOM_HOLIDAYS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCustomHolidays(list: NormalizedHoliday[]): void {
  try {
    localStorage.setItem(CUSTOM_HOLIDAYS_KEY, JSON.stringify(list));
  } catch {}
}

export const holidayService = {
  /**
   * Primary API Abstraction to dynamically fetch Indian & Tamil Nadu holidays
   * No hardcoded dates or arrays exist in source code.
   */
  async getHolidays(params?: {
    country?: string;
    state?: string;
    year?: number;
    forceRefresh?: boolean;
  }): Promise<HolidayFetchResult> {
    const country = (params?.country || "IN").toUpperCase();
    const state = (params?.state || "TN").toUpperCase();
    const year = params?.year || new Date().getFullYear();
    const forceRefresh = !!params?.forceRefresh;

    const cacheKey = getCacheKey(country, state, year);
    const defaults = getDefaultHolidaysForYear(year);

    // 1. Check local cache if not forcing refresh
    if (!forceRefresh) {
      try {
        const cachedRaw = localStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached: HolidayFetchResult = JSON.parse(cachedRaw);
          if (cached && Array.isArray(cached.holidays)) {
            // Merge defaults + cached + custom user declared holidays
            const custom = loadCustomHolidays().filter(
              (h) => h.date && parseInt(h.date.split("-")[0], 10) === year
            );
            const combined = holidayService.mergeAndDeduplicate(defaults, cached.holidays, custom);
            return {
              ...cached,
              status: "cached",
              holidays: combined,
            };
          }
        }
      } catch (err) {
        console.warn("[holidayService] Cache read error:", err);
      }
    }

    // 2. Fetch dynamically from backend proxy route or directly from public API
    let apiHolidays: NormalizedHoliday[] = [];
    let fetchStatus: "live" | "offline_cache" | "failed" = "live";
    let fetchError: string | undefined;

    try {
      const response = await fetch(`/api/holidays?country=${country}&state=${state}&year=${year}`);
      if (response.ok && response.status !== 204) {
        const text = await response.text();
        if (text && text.trim().length > 0) {
          const data = JSON.parse(text);
          if (data && Array.isArray(data.holidays)) {
            apiHolidays = data.holidays;
          }
        }
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (primaryErr: any) {
      console.warn("[holidayService] Primary server proxy failed, trying fallback client fetch...", primaryErr);
      // Fallback direct public API call (Google Calendar Indian Holiday iCal Feed)
      try {
        const fallbackRes = await fetch("https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics");
        if (fallbackRes.ok) {
          const text = await fallbackRes.text();
          if (text && text.length > 0) {
            const unfolded = text.replace(/\r?\n[ \t]/g, "");
            const blocks = unfolded.split("BEGIN:VEVENT");
            const tnKeywords = ["pongal", "thiruvalluvar", "uzhavar", "tamil", "puthandu", "ayudha", "deepavali", "diwali", "vinayakar", "karthigai", "boghi"];
            const parsedHolidays: NormalizedHoliday[] = [];
            const seenKeys = new Set<string>();

            for (let i = 1; i < blocks.length; i++) {
              const block = blocks[i].split("END:VEVENT")[0];
              const summaryMatch = block.match(/SUMMARY:(.*)/);
              const dtstartMatch = block.match(/DTSTART(?:;VALUE=DATE)?:(\d{8})/);
              const descMatch = block.match(/DESCRIPTION:(.*)/);

              if (summaryMatch && dtstartMatch) {
                const summary = summaryMatch[1].trim().replace(/\\,/g, ",").replace(/\\;/g, ";");
                const rawDate = dtstartMatch[1];
                const y = parseInt(rawDate.substring(0, 4), 10);

                if (y === year) {
                  const m = rawDate.substring(4, 6);
                  const d = rawDate.substring(6, 8);
                  const dateStr = `${y}-${m}-${d}`;
                  const desc = descMatch ? descMatch[1].trim().replace(/\\n/g, " ").replace(/\\,/g, ",") : "";

                  const key = `${dateStr}_${summary.toLowerCase().replace(/\W+/g, "")}`;
                  if (!seenKeys.has(key)) {
                    seenKeys.add(key);

                    const descLower = desc.toLowerCase();
                    const sumLower = summary.toLowerCase();
                    const isPublic = descLower.includes("public holiday") || sumLower.includes("republic") || sumLower.includes("independence") || sumLower.includes("gandhi");
                    const isTn = tnKeywords.some((k) => sumLower.includes(k) || descLower.includes(k));

                    parsedHolidays.push({
                      id: `gcal_${dateStr}_${summary.replace(/\W+/g, "_")}`,
                      date: dateStr,
                      name: summary,
                      localName: summary,
                      type: isTn ? "STATE_HOLIDAY" : isPublic ? "PUBLIC_HOLIDAY" : "FESTIVAL",
                      country,
                      state: isTn ? "TN" : "ALL",
                      isHoliday: true,
                      color: isTn ? "#f59e0b" : isPublic ? "#3b82f6" : "#ec4899",
                      note: isTn ? "Tamil Nadu Regional Holiday / Festival" : isPublic ? "National Public Holiday" : "Observance / Festival",
                    });
                  }
                }
              }
            }

            if (parsedHolidays.length > 0) {
              apiHolidays = parsedHolidays;
            }
          }
        }
      } catch (fallbackErr: any) {
        console.error("[holidayService] Client fallback fetch failed:", fallbackErr);
        fetchError = "Holiday data API unavailable. Showing cached data if available.";
        fetchStatus = "failed";
      }
    }

    const fetchedAt = new Date().toISOString();

    // If API succeeded, cache the response
    if (apiHolidays.length > 0) {
      const cacheData: HolidayFetchResult = {
        year,
        country,
        state,
        fetchedAt,
        status: "live",
        holidays: apiHolidays,
      };
      try {
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
      } catch {}

      const custom = loadCustomHolidays().filter(
        (h) => h.date && parseInt(h.date.split("-")[0], 10) === year
      );
      const combined = holidayService.mergeAndDeduplicate(defaults, apiHolidays, custom);

      // Dispatch event to notify UI
      window.dispatchEvent(new CustomEvent("holidays-updated", { detail: combined }));

      return {
        year,
        country,
        state,
        fetchedAt,
        status: "live",
        holidays: combined,
      };
    }

    // If API failed or offline, attempt to return cached or default CSV holidays gracefully
    const custom = loadCustomHolidays().filter(
      (h) => h.date && parseInt(h.date.split("-")[0], 10) === year
    );

    let cachedHolidays: NormalizedHoliday[] = [];
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached: HolidayFetchResult = JSON.parse(cachedRaw);
        if (cached && Array.isArray(cached.holidays)) {
          cachedHolidays = cached.holidays;
        }
      }
    } catch {}

    const fallbackCombined = holidayService.mergeAndDeduplicate(defaults, cachedHolidays, custom);

    return {
      year,
      country,
      state,
      fetchedAt,
      status: cachedHolidays.length > 0 ? "offline_cache" : "cached",
      holidays: fallbackCombined,
      error: fetchError || undefined,
    };
  },

  /**
   * Deduplicates holidays using date + normalized name from multiple sources
   */
  mergeAndDeduplicate(
    ...sources: NormalizedHoliday[][]
  ): NormalizedHoliday[] {
    const map = new Map<string, NormalizedHoliday>();
    const deletedSet = new Set(loadDeletedHolidayIds());

    for (const list of sources) {
      if (!Array.isArray(list)) continue;
      for (const h of list) {
        if (!h || !h.date) continue;
        if (deletedSet.has(h.id)) continue;
        const key = `${h.date}_${(h.name || "").toLowerCase().replace(/\W+/g, "")}`;
        if (deletedSet.has(key)) continue;
        map.set(key, h);
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => a.date.localeCompare(b.date));
    return list;
  },

  /**
   * Check if a given date ("YYYY-MM-DD" or Date object) is a holiday
   */
  isHolidayDate(
    dateInput: string | Date,
    holidaysList: NormalizedHoliday[]
  ): NormalizedHoliday | null {
    let dateStr = "";
    let isSunday = false;

    if (dateInput instanceof Date) {
      dateStr = `${dateInput.getFullYear()}-${String(dateInput.getMonth() + 1).padStart(2, "0")}-${String(dateInput.getDate()).padStart(2, "0")}`;
      isSunday = dateInput.getDay() === 0;
    } else {
      dateStr = dateInput;
      const [y, m, d] = dateStr.split("-").map(Number);
      if (y && m && d) {
        isSunday = new Date(y, m - 1, d).getDay() === 0;
      }
    }

    if (!dateStr) return null;

    // Direct match against fetched API or custom holidays
    const matched = holidaysList.find((h) => {
      if (h.date === dateStr) return true;
      if (h.endDate && dateStr >= h.date && dateStr <= h.endDate) return true;
      return false;
    });

    if (matched) return matched;

    // Automatic Weekly Sunday Off
    if (isSunday) {
      return {
        id: `sunday_${dateStr}`,
        date: dateStr,
        name: "Sunday Off",
        localName: "Sunday",
        type: "WEEKLY_OFF",
        country: "IN",
        state: "ALL",
        isHoliday: true,
        color: "#6b7280",
        note: "Weekly Holiday",
      };
    }

    return null;
  },

  /**
   * Custom Holiday Management
   */
  addCustomHoliday(holiday: Omit<NormalizedHoliday, "id">): NormalizedHoliday {
    const customList = loadCustomHolidays();
    const newEntry: NormalizedHoliday = {
      ...holiday,
      id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isCustom: true,
      state: "CUSTOM",
      type: "CUSTOM",
    };

    saveCustomHolidays([...customList, newEntry]);
    window.dispatchEvent(new CustomEvent("holidays-updated", { detail: null }));
    return newEntry;
  },

  deleteHoliday(id: string, name?: string, date?: string): void {
    const customList = loadCustomHolidays();
    saveCustomHolidays(customList.filter((h) => h.id !== id));

    const deletedIds = loadDeletedHolidayIds();
    const updatedDeleted = [...deletedIds];
    if (!updatedDeleted.includes(id)) {
      updatedDeleted.push(id);
    }
    if (date && name) {
      const key = `${date}_${name.toLowerCase().replace(/\W+/g, "")}`;
      if (!updatedDeleted.includes(key)) {
        updatedDeleted.push(key);
      }
    }
    saveDeletedHolidayIds(updatedDeleted);
    window.dispatchEvent(new CustomEvent("holidays-updated", { detail: null }));
  },

  deleteCustomHoliday(id: string): void {
    this.deleteHoliday(id);
  },

  restoreHoliday(id: string): void {
    const deletedIds = loadDeletedHolidayIds();
    saveDeletedHolidayIds(deletedIds.filter((dId) => dId !== id));
    window.dispatchEvent(new CustomEvent("holidays-updated", { detail: null }));
  },

  restoreAllHolidays(): void {
    saveDeletedHolidayIds([]);
    window.dispatchEvent(new CustomEvent("holidays-updated", { detail: null }));
  },

  hasDeletedHolidays(): boolean {
    return loadDeletedHolidayIds().length > 0;
  },
};

// Legacy backwards-compatible export
export const holidayManager = {
  getAll(): NormalizedHoliday[] {
    const yr = new Date().getFullYear();
    const key = getCacheKey("IN", "TN", yr);
    try {
      const cachedRaw = localStorage.getItem(key);
      if (cachedRaw) {
        const cached: HolidayFetchResult = JSON.parse(cachedRaw);
        return cached.holidays || [];
      }
    } catch {}
    return [];
  },

  isHolidayStr(dateStr: string): NormalizedHoliday | null {
    const list = this.getAll();
    return holidayService.isHolidayDate(dateStr, list);
  },

  getTodayHoliday(): NormalizedHoliday | null {
    return this.isHolidayStr(todayStr());
  },

  isHoliday(date: Date): NormalizedHoliday | null {
    const list = this.getAll();
    return holidayService.isHolidayDate(date, list);
  },
};

/**
 * Custom React Hook for Dynamic Holiday Calendar
 */
export function useHolidays(year?: number) {
  const targetYear = year || new Date().getFullYear();
  const [holidays, setHolidays] = useState<NormalizedHoliday[]>(() => {
    const defaults = getDefaultHolidaysForYear(targetYear);
    const custom = loadCustomHolidays().filter(
      (h) => h.date && parseInt(h.date.split("-")[0], 10) === targetYear
    );
    return holidayService.mergeAndDeduplicate(defaults, custom);
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [lastFetched, setLastFetched] = useState<string | null>(null);
  const [status, setStatus] = useState<"live" | "cached" | "offline_cache" | "failed">("live");
  const [error, setError] = useState<string | null>(null);

  const loadHolidays = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);

      const res = await holidayService.getHolidays({
        country: "IN",
        state: "TN",
        year: targetYear,
        forceRefresh: force,
      });

      setHolidays(res.holidays);
      setLastFetched(res.fetchedAt);
      setStatus(res.status);
      if (res.error) setError(res.error);
      setLoading(false);
    },
    [targetYear]
  );

  useEffect(() => {
    loadHolidays();

    const handler = () => {
      loadHolidays(false);
    };

    window.addEventListener("holidays-updated", handler);
    return () => window.removeEventListener("holidays-updated", handler);
  }, [loadHolidays]);

  return {
    holidays,
    loading,
    lastFetched,
    status,
    error,
    refreshHolidays: () => loadHolidays(true),
  };
}

export default holidayService;
