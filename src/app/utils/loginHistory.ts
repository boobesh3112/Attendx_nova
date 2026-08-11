import { useState, useEffect } from "react";

export type LoginMethod = "password" | "pin" | "pattern" | "fingerprint" | "face";
export type DeviceType = "mobile" | "tablet" | "desktop";

export interface LoginEvent {
  id: string;
  method: LoginMethod;
  device: DeviceType;
  browser: string;
  appVersion: string;
  timestamp: string;      // ISO
  sessionEndAt?: string;  // ISO — set when session ends
  isActive: boolean;
}

const HISTORY_KEY = "attendx_login_history";
const SESSION_KEY = "attendx_current_session";
const MAX_EVENTS  = 30;

const APP_VERSION = "2.0.0";

function detectDevice(): DeviceType {
  const ua = navigator.userAgent;
  if (/tablet|ipad|playbook|silk/i.test(ua)) return "tablet";
  if (/mobile|android|iphone|ipod|blackberry|opera mini|iemobile/i.test(ua)) return "mobile";
  return "desktop";
}

function detectBrowser(): string {
  const ua = navigator.userAgent;
  if (ua.includes("Chrome") && !ua.includes("Edg")) return "Chrome";
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Safari") && !ua.includes("Chrome")) return "Safari";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("OPR") || ua.includes("Opera")) return "Opera";
  return "Browser";
}

function loadHistory(): LoginEvent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function saveHistory(list: LoginEvent[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_EVENTS)));
    window.dispatchEvent(new CustomEvent("login-history-updated", { detail: list }));
  } catch {}
}

export const loginHistory = {
  getAll(): LoginEvent[] { return loadHistory(); },

  getCurrentSessionId(): string | null {
    try { return localStorage.getItem(SESSION_KEY); } catch { return null; }
  },

  record(method: LoginMethod): LoginEvent {
    const list = loadHistory();
    // mark all previous sessions as inactive
    const updated = list.map(e => ({ ...e, isActive: false }));
    const entry: LoginEvent = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      method,
      device: detectDevice(),
      browser: detectBrowser(),
      appVersion: APP_VERSION,
      timestamp: new Date().toISOString(),
      isActive: true,
    };
    const next = [entry, ...updated];
    saveHistory(next);
    try { localStorage.setItem(SESSION_KEY, entry.id); } catch {}
    return entry;
  },

  endSession(): void {
    const sessionId = this.getCurrentSessionId();
    if (!sessionId) return;
    const list = loadHistory();
    const updated = list.map(e =>
      e.id === sessionId
        ? { ...e, isActive: false, sessionEndAt: new Date().toISOString() }
        : e
    );
    saveHistory(updated);
    try { localStorage.removeItem(SESSION_KEY); } catch {}
  },

  clear(): void {
    saveHistory([]);
    try { localStorage.removeItem(SESSION_KEY); } catch {}
  },
};

export function sessionDuration(event: LoginEvent): string {
  const start = new Date(event.timestamp).getTime();
  const end = event.sessionEndAt ? new Date(event.sessionEndAt).getTime() : Date.now();
  const mins = Math.floor((end - start) / 60000);
  if (mins < 1) return "< 1 min";
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function useLoginHistory(): LoginEvent[] {
  const [list, setList] = useState<LoginEvent[]>(() => loginHistory.getAll());
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<LoginEvent[]>).detail;
      setList(Array.isArray(detail) ? detail : []);
    };
    window.addEventListener("login-history-updated", handler as EventListener);
    return () => window.removeEventListener("login-history-updated", handler as EventListener);
  }, []);
  return list;
}
