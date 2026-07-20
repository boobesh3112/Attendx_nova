import { useState, useEffect, useRef } from "react";

export type ShakeAction =
  | "refresh_dashboard"
  | "open_ai_assistant"
  | "quick_attendance"
  | "backup_data"
  | "undo_last"
  | "open_notifications"
  | "open_timetable"
  | "toggle_theme"
  | "mark_attendance"
  | "none";

export type ShakeSensitivity = "low" | "medium" | "high";

export interface ShakeSettings {
  enabled: boolean;
  action: ShakeAction;
  sensitivity: ShakeSensitivity;
  vibration: boolean;
  sound: boolean;
  cooldownMs: number;
}

export const ACTION_LABELS: Record<ShakeAction, string> = {
  refresh_dashboard:   "Refresh Dashboard",
  open_ai_assistant:   "Open AI Assistant",
  quick_attendance:    "Quick Attendance",
  backup_data:         "Backup Data",
  undo_last:           "Undo Last Action",
  open_notifications:  "Open Notifications",
  open_timetable:      "Open Timetable",
  toggle_theme:        "Toggle Theme",
  mark_attendance:     "Mark Attendance",
  none:                "No Action",
};

export const ACTION_EMOJIS: Record<ShakeAction, string> = {
  refresh_dashboard:  "🔄",
  open_ai_assistant:  "🤖",
  quick_attendance:   "⚡",
  backup_data:        "💾",
  undo_last:          "↩️",
  open_notifications: "🔔",
  open_timetable:     "📅",
  toggle_theme:       "🌙",
  mark_attendance:    "✅",
  none:               "✕",
};

const SENSITIVITY_THRESHOLDS: Record<ShakeSensitivity, number> = {
  low:    28,
  medium: 18,
  high:   10,
};

const SETTINGS_KEY = "attendx_shake_settings";

const DEFAULT_SETTINGS: ShakeSettings = {
  enabled: false,
  action: "refresh_dashboard",
  sensitivity: "medium",
  vibration: true,
  sound: false,
  cooldownMs: 2000,
};

export function loadShakeSettings(): ShakeSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}

export function saveShakeSettings(settings: ShakeSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent("shake-settings-updated", { detail: settings }));
  } catch {}
}

// ─── Shake Detector ───────────────────────────────────────────────────────────

class ShakeDetector {
  private lastX: number | null = null;
  private lastY: number | null = null;
  private lastZ: number | null = null;
  private lastTrigger = 0;
  private handler: (() => void) | null = null;
  private listener: ((e: DeviceMotionEvent) => void) | null = null;

  start(onShake: () => void): void {
    this.handler = onShake;
    this.listener = (e) => this.handleMotion(e);

    if (!("DeviceMotionEvent" in window)) return;

    // iOS 13+ requires permission
    const DMA = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DMA.requestPermission === "function") {
      DMA.requestPermission()
        .then((state) => {
          if (state === "granted" && this.listener) {
            window.addEventListener("devicemotion", this.listener);
          }
        })
        .catch(() => {});
    } else {
      window.addEventListener("devicemotion", this.listener);
    }
  }

  stop(): void {
    if (this.listener) {
      window.removeEventListener("devicemotion", this.listener);
      this.listener = null;
    }
    this.handler = null;
  }

  getSettings(): ShakeSettings {
    return loadShakeSettings();
  }

  private handleMotion(e: DeviceMotionEvent): void {
    const s = loadShakeSettings();
    if (!s.enabled || s.action === "none") return;

    const acc = e.accelerationIncludingGravity;
    if (!acc?.x || !acc?.y || !acc?.z) return;

    if (this.lastX === null) {
      this.lastX = acc.x;
      this.lastY = acc.y;
      this.lastZ = acc.z;
      return;
    }

    const delta = Math.abs(acc.x - this.lastX) + Math.abs(acc.y - (this.lastY ?? 0)) + Math.abs(acc.z - (this.lastZ ?? 0));
    this.lastX = acc.x;
    this.lastY = acc.y;
    this.lastZ = acc.z;

    const threshold = SENSITIVITY_THRESHOLDS[s.sensitivity];
    const now = Date.now();

    if (delta > threshold && now - this.lastTrigger > s.cooldownMs) {
      this.lastTrigger = now;
      if (s.vibration && "vibrate" in navigator) {
        navigator.vibrate([30, 20, 30]);
      }
      this.handler?.();
    }
  }
}

export const shakeDetector = new ShakeDetector();

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useShakeSettings() {
  const [settings, setSettings] = useState<ShakeSettings>(loadShakeSettings);

  useEffect(() => {
    const handler = (e: Event) => setSettings((e as CustomEvent<ShakeSettings>).detail);
    window.addEventListener("shake-settings-updated", handler as EventListener);
    return () => window.removeEventListener("shake-settings-updated", handler as EventListener);
  }, []);

  const update = (patch: Partial<ShakeSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveShakeSettings(next);
  };

  return { settings, update };
}

// ─── Permission helper ────────────────────────────────────────────────────────

export async function requestMotionPermission(): Promise<boolean> {
  if (!("DeviceMotionEvent" in window)) return false;
  const DMA = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
  if (typeof DMA.requestPermission !== "function") return true; // Android — no permission needed
  try {
    const result = await DMA.requestPermission();
    return result === "granted";
  } catch { return false; }
}
