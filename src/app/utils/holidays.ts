import { useState, useEffect, useCallback } from "react";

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
const CACHE_PREFIX = "attendx_holidays_cache";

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

    // 1. Check local cache if not forcing refresh
    if (!forceRefresh) {
      try {
        const cachedRaw = localStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached: HolidayFetchResult = JSON.parse(cachedRaw);
          if (cached && Array.isArray(cached.holidays)) {
            // Merge with any custom user declared holidays
            const custom = loadCustomHolidays().filter(
              (h) => h.date && parseInt(h.date.split("-")[0], 10) === year
            );
            const combined = holidayService.mergeAndDeduplicate(cached.holidays, custom);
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
      // Fallback direct public API call (Nager.Date API)
      try {
        const fallbackRes = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${country}`, {
          headers: {
            "Accept": "application/json",
            "User-Agent": "AttendX-App/1.0",
          },
        });
        if (fallbackRes.ok && fallbackRes.status !== 204) {
          const text = await fallbackRes.text();
          if (text && text.trim().length > 0) {
            const raw = JSON.parse(text);
            if (Array.isArray(raw)) {
              apiHolidays = raw.map((item: any) => {
                const dateStr = item.date;
                const normName = item.name.trim();
                const isTnState = Array.isArray(item.counties) && item.counties.some((c: string) => c.includes("TN"));
                return {
                  id: `nager_${dateStr}_${normName.replace(/\W+/g, "_")}`,
                  date: dateStr,
                  name: normName,
                  localName: item.localName || normName,
                  type: isTnState ? "STATE_HOLIDAY" : "PUBLIC_HOLIDAY",
                  country,
                  state: isTnState ? "TN" : "ALL",
                  isHoliday: true,
                  color: isTnState ? "#f59e0b" : "#3b82f6",
                  note: isTnState ? "Tamil Nadu Regional Holiday" : "National Public Holiday",
                };
              });
            }
          }
        } else {
          throw new Error("Direct API fallback unavailable");
        }
      } catch (fallbackErr: any) {
        console.error("[holidayService] All API calls failed:", fallbackErr);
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
      const combined = holidayService.mergeAndDeduplicate(apiHolidays, custom);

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

    // If API failed, attempt to return stale cached data gracefully
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached: HolidayFetchResult = JSON.parse(cachedRaw);
        if (cached && Array.isArray(cached.holidays)) {
          const custom = loadCustomHolidays().filter(
            (h) => h.date && parseInt(h.date.split("-")[0], 10) === year
          );
          const combined = holidayService.mergeAndDeduplicate(cached.holidays, custom);
          return {
            ...cached,
            status: "offline_cache",
            holidays: combined,
            error: "Using cached holiday data (offline / API issue)",
          };
        }
      }
    } catch {}

    // No cache & API failed
    return {
      year,
      country,
      state,
      fetchedAt,
      status: "failed",
      holidays: [],
      error: fetchError || "Holiday data unavailable",
    };
  },

  /**
   * Deduplicates holidays using date + normalized name
   */
  mergeAndDeduplicate(
    apiHolidays: NormalizedHoliday[],
    customHolidays: NormalizedHoliday[]
  ): NormalizedHoliday[] {
    const map = new Map<string, NormalizedHoliday>();

    for (const h of apiHolidays) {
      if (!h.date) continue;
      const key = `${h.date}_${(h.name || "").toLowerCase().replace(/\W+/g, "")}`;
      map.set(key, h);
    }

    for (const ch of customHolidays) {
      if (!ch.date) continue;
      const key = `${ch.date}_${(ch.name || "").toLowerCase().replace(/\W+/g, "")}`;
      map.set(key, { ...ch, isCustom: true });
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

  deleteCustomHoliday(id: string): void {
    const customList = loadCustomHolidays();
    saveCustomHolidays(customList.filter((h) => h.id !== id));
    window.dispatchEvent(new CustomEvent("holidays-updated", { detail: null }));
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
  const [holidays, setHolidays] = useState<NormalizedHoliday[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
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
