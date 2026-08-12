// Enhanced Shake Gesture Engine & Accelerometer Calibrator for AttendX
import { useState, useEffect } from "react";
import { haptics } from "./haptics";
import { tts } from "./tts";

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
  | "export_report"
  | "speak_summary"
  | "emergency_sos"
  | "toggle_privacy"
  | "lock_screen"
  | "random_quote"
  | "none";

export type ShakeSensitivity = "low" | "medium" | "high" | "custom";
export type ShakeAxis = "all" | "x" | "y" | "z";
export type ShakeSound = "chime" | "click" | "beep" | "swoosh" | "none";

export interface ShakeLogEntry {
  id: string;
  timestamp: number;
  action: ShakeAction;
  delta: number;
}

export interface ShakeSettings {
  enabled: boolean;
  action: ShakeAction;
  sensitivity: ShakeSensitivity;
  sensitivityValue: number; // 5 (ultra sensitive) to 35 (very hard shake)
  axis: ShakeAxis;
  vibration: boolean;
  sound: ShakeSound;
  cooldownMs: number;
  doubleShake: boolean; // Requires 2 shakes within 1 second
  voiceAnnouncement: boolean;
}

export const ACTION_LABELS: Record<ShakeAction, string> = {
  refresh_dashboard:   "Refresh Dashboard",
  open_ai_assistant:   "Open AI Assistant",
  quick_attendance:    "Quick Attendance",
  backup_data:         "Backup Data History",
  undo_last:           "Undo Last Action",
  open_notifications:  "Open Notifications",
  open_timetable:      "Open Timetable",
  toggle_theme:        "Toggle Light/Dark Theme",
  mark_attendance:     "Mark Class Attendance",
  export_report:       "Export Attendance Report",
  speak_summary:       "Speak Daily Briefing",
  emergency_sos:       "Trigger Emergency Alert",
  toggle_privacy:      "Toggle Privacy Shield",
  lock_screen:         "Lock / Sign Out Session",
  random_quote:        "Motivational Quote",
  none:                "Disabled (No Action)",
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
  export_report:      "📊",
  speak_summary:      "🔊",
  emergency_sos:      "🚨",
  toggle_privacy:     "👁️",
  lock_screen:        "🔒",
  random_quote:       "💡",
  none:               "✕",
};

export const ACTION_DESCRIPTIONS: Record<ShakeAction, string> = {
  refresh_dashboard:   "Reload latest class lists and live sync",
  open_ai_assistant:   "Launch Gemini class rep assistant",
  quick_attendance:    "Jump directly to active period mark sheet",
  backup_data:         "Create local encrypted snapshot",
  undo_last:           "Revert last marked student status",
  open_notifications:  "View recent alerts and voice logs",
  open_timetable:      "Open weekly class schedule grid",
  toggle_theme:        "Switch color theme instantly",
  mark_attendance:     "Open attendance quick marker",
  export_report:       "Download PDF or Excel report",
  speak_summary:       "Announce morning schedule briefing",
  emergency_sos:       "Alert class rep with loud chime",
  toggle_privacy:      "Mask sensitive student roll numbers",
  lock_screen:         "Lock application session",
  random_quote:        "Display study motivation card",
  none:                "Do nothing when device is shaken",
};

export const SENSITIVITY_THRESHOLDS: Record<ShakeSensitivity, number> = {
  low:    28, // Hard shake
  medium: 18, // Normal shake
  high:   10, // Light shake
  custom: 15,
};

const SETTINGS_KEY = "attendx_shake_settings";
const HISTORY_KEY = "attendx_shake_history";

const DEFAULT_SETTINGS: ShakeSettings = {
  enabled: false,
  action: "refresh_dashboard",
  sensitivity: "medium",
  sensitivityValue: 18,
  axis: "all",
  vibration: true,
  sound: "chime",
  cooldownMs: 2000,
  doubleShake: false,
  voiceAnnouncement: true,
};

export function loadShakeSettings(): ShakeSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveShakeSettings(settings: ShakeSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent("shake-settings-updated", { detail: settings }));
  } catch {}
}

export function loadShakeHistory(): ShakeLogEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addShakeHistoryEntry(action: ShakeAction, delta: number): ShakeLogEntry[] {
  try {
    const history = loadShakeHistory();
    const newEntry: ShakeLogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      action,
      delta: Math.round(delta),
    };
    const updated = [newEntry, ...history].slice(0, 30); // Keep last 30 entries
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("shake-history-updated", { detail: updated }));
    return updated;
  } catch {
    return [];
  }
}

export function clearShakeHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    window.dispatchEvent(new CustomEvent("shake-history-updated", { detail: [] }));
  } catch {}
}

// ─── Play Audio FX on Shake ───────────────────────────────────────────────────

function playShakeSoundEffect(effect: ShakeSound) {
  if (effect === "none" || typeof window === "undefined") return;
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (effect === "chime") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.2); // C6
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (effect === "beep") {
      osc.type = "square";
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (effect === "click") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1200, now);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (effect === "swoosh") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.25);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {}
}

// ─── Shake Detector Engine ─────────────────────────────────────────────────────

class ShakeDetector {
  private lastX: number | null = null;
  private lastY: number | null = null;
  private lastZ: number | null = null;
  private lastTrigger = 0;
  private firstShakeTime = 0;
  private pendingFirstShake = false;
  private handler: ((action: ShakeAction) => void) | null = null;
  private listener: ((e: DeviceMotionEvent) => void) | null = null;

  start(onShake: (action: ShakeAction) => void): void {
    this.handler = onShake;
    this.listener = (e) => this.handleMotion(e);

    if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) return;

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
    if (typeof window !== "undefined" && this.listener) {
      window.removeEventListener("devicemotion", this.listener);
      this.listener = null;
    }
    this.handler = null;
  }

  getSettings(): ShakeSettings {
    return loadShakeSettings();
  }

  // Simulate shake trigger manually (for testing or UI button triggers)
  simulateShake(overrideAction?: ShakeAction): void {
    const s = loadShakeSettings();
    const actionToRun = overrideAction || s.action;
    if (actionToRun === "none") return;

    if (s.vibration) {
      haptics.preset("warning", "shake");
    }

    playShakeSoundEffect(s.sound);

    if (s.voiceAnnouncement) {
      tts.speak(`Gesture triggered: ${ACTION_LABELS[actionToRun]}`, { force: true });
    }

    addShakeHistoryEntry(actionToRun, 25);
    this.handler?.(actionToRun);

    // Dispatch global event for App navigation listener
    window.dispatchEvent(
      new CustomEvent("shake-gesture-triggered", {
        detail: { action: actionToRun, simulated: true },
      })
    );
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

    const dx = Math.abs(acc.x - this.lastX);
    const dy = Math.abs(acc.y - (this.lastY ?? 0));
    const dz = Math.abs(acc.z - (this.lastZ ?? 0));

    this.lastX = acc.x;
    this.lastY = acc.y;
    this.lastZ = acc.z;

    let delta = 0;
    if (s.axis === "x") delta = dx;
    else if (s.axis === "y") delta = dy;
    else if (s.axis === "z") delta = dz;
    else delta = dx + dy + dz;

    const threshold = s.sensitivity === "custom" ? s.sensitivityValue : SENSITIVITY_THRESHOLDS[s.sensitivity];
    const now = Date.now();

    // Broadcast live motion metrics for the visual calibrator UI
    window.dispatchEvent(
      new CustomEvent("motion-data", {
        detail: {
          x: acc.x.toFixed(1),
          y: acc.y.toFixed(1),
          z: acc.z.toFixed(1),
          delta: Math.round(delta),
          threshold,
        },
      })
    );

    if (delta > threshold) {
      if (s.doubleShake) {
        if (!this.pendingFirstShake) {
          this.pendingFirstShake = true;
          this.firstShakeTime = now;
          haptics.preset("tick", "shake");
          return;
        } else {
          if (now - this.firstShakeTime < 1000) {
            // Second shake confirmed within 1 sec!
            this.pendingFirstShake = false;
          } else {
            // Timeout expired, reset
            this.pendingFirstShake = true;
            this.firstShakeTime = now;
            return;
          }
        }
      }

      if (now - this.lastTrigger > s.cooldownMs) {
        this.lastTrigger = now;

        if (s.vibration) {
          haptics.preset("warning", "shake");
        }

        playShakeSoundEffect(s.sound);

        if (s.voiceAnnouncement) {
          tts.speak(`Gesture triggered: ${ACTION_LABELS[s.action]}`);
        }

        addShakeHistoryEntry(s.action, delta);
        this.handler?.(s.action);

        window.dispatchEvent(
          new CustomEvent("shake-gesture-triggered", {
            detail: { action: s.action, simulated: false },
          })
        );
      }
    }
  }
}

export const shakeDetector = new ShakeDetector();

// ─── React Hook ───────────────────────────────────────────────────────────────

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

// ─── Permission Helper ────────────────────────────────────────────────────────

export async function requestMotionPermission(): Promise<boolean> {
  if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) return false;
  const DMA = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
  if (typeof DMA.requestPermission !== "function") return true; // Android / Non-iOS
  try {
    const result = await DMA.requestPermission();
    return result === "granted";
  } catch {
    return false;
  }
}
