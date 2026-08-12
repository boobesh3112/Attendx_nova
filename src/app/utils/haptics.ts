// Enhanced Haptic & Vibration Feedback Engine with Pattern Controller for AttendX
import { useState, useEffect } from "react";

export type HapticPreset =
  | "light"
  | "medium"
  | "heavy"
  | "success"
  | "error"
  | "warning"
  | "heartbeat"
  | "double"
  | "triple"
  | "sos"
  | "bump"
  | "wave"
  | "tick"
  | "pop"
  | "ramp";

export interface HapticCategorySettings {
  ui: boolean;        // Button clicks, tab switches, menu opens
  success: boolean;   // Action completion, save, confirm
  error: boolean;     // Invalid input, fail, warning
  gesture: boolean;   // Swipes, drag, pull to refresh
  shake: boolean;     // Accelerometer shake events
  timer: boolean;     // Break timer, countdown alerts
}

export interface HapticSettings {
  enabled: boolean;
  intensity: number;  // 0.0 to 1.0 (0% to 100%)
  visualSimulate: boolean; // Visual screen pulse/wave simulation when vibration triggers
  categories: HapticCategorySettings;
  customPattern: number[]; // e.g. [50, 30, 50, 30, 100]
}

const SETTINGS_KEY = "attendx_haptic_settings";

const DEFAULT_SETTINGS: HapticSettings = {
  enabled: true,
  intensity: 1.0,
  visualSimulate: true,
  categories: {
    ui: true,
    success: true,
    error: true,
    gesture: true,
    shake: true,
    timer: true,
  },
  customPattern: [40, 30, 40, 30, 80],
};

export const HAPTIC_PATTERNS: Record<HapticPreset, { label: string; desc: string; pattern: number[] }> = {
  light:     { label: "Light Tap",       desc: "Short 10ms subtle tick",         pattern: [10] },
  medium:    { label: "Medium Click",    desc: "Standard 20ms button press",     pattern: [20] },
  heavy:     { label: "Heavy Impact",    desc: "Strong 50ms confirmation",      pattern: [50] },
  success:   { label: "Success Chime",   desc: "Ascending triple pulse",         pattern: [12, 30, 24, 30, 40] },
  error:     { label: "Error Buzz",      desc: "Double sharp warning buzz",      pattern: [60, 40, 60] },
  warning:   { label: "Warning Alert",   desc: "Triple attention pulse",        pattern: [30, 20, 30, 20, 30] },
  heartbeat: { label: "Heartbeat",       desc: "Double cardiac thump",           pattern: [40, 60, 80] },
  double:    { label: "Double Tap",      desc: "Two quick crisp ticks",          pattern: [15, 30, 15] },
  triple:    { label: "Triple Burst",    desc: "Three rapid micro vibrations",   pattern: [10, 20, 10, 20, 10] },
  sos:       { label: "SOS Signal",      desc: "Emergency Morse code pattern",   pattern: [30,10,30,10,30, 40, 80,20,80,20,80, 40, 30,10,30,10,30] },
  bump:      { label: "Soft Bump",       desc: "Gentle low frequency nudge",     pattern: [25, 15, 10] },
  wave:      { label: "Vibration Wave",  desc: "Crescendo ramping vibration",    pattern: [10, 20, 20, 20, 30, 20, 50] },
  tick:      { label: "Crisp Tick",      desc: "Ultra-precise 6ms haptic tick",  pattern: [6] },
  pop:       { label: "Bubble Pop",      desc: "Quick pop sensation",            pattern: [12, 10, 35] },
  ramp:      { label: "Ramp Up",         desc: "Gradual building vibration",     pattern: [15, 20, 30, 20, 50, 20, 75] },
};

export function loadHapticSettings(): HapticSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      categories: { ...DEFAULT_SETTINGS.categories, ...(parsed.categories || {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveHapticSettings(settings: HapticSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent("haptic-settings-updated", { detail: settings }));
  } catch {}
}

// ─── Core Vibration Function ──────────────────────────────────────────────────

export function triggerVibration(pattern: number[], category: keyof HapticCategorySettings = "ui"): boolean {
  const settings = loadHapticSettings();
  if (!settings.enabled || settings.intensity === 0) return false;
  if (!settings.categories[category]) return false;

  // Scale pattern durations according to intensity setting
  const scaledPattern = pattern.map((dur, i) =>
    i % 2 === 0 ? Math.max(1, Math.round(dur * settings.intensity)) : dur
  );

  let vibrateSuccess = false;
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      vibrateSuccess = navigator.vibrate(scaledPattern);
    } catch {}
  }

  // Visual simulation event for screen pulse / visual feedback
  if (settings.visualSimulate && typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("haptic-vibrated", {
        detail: {
          pattern: scaledPattern,
          intensity: settings.intensity,
          category,
          vibrated: vibrateSuccess,
        },
      })
    );
  }

  return vibrateSuccess;
}

// ─── Haptics Export Interface (Backward Compatible) ──────────────────────────

export const haptics = {
  light: () => triggerVibration(HAPTIC_PATTERNS.light.pattern, "ui"),
  medium: () => triggerVibration(HAPTIC_PATTERNS.medium.pattern, "ui"),
  heavy: () => triggerVibration(HAPTIC_PATTERNS.heavy.pattern, "ui"),
  success: () => triggerVibration(HAPTIC_PATTERNS.success.pattern, "success"),
  error: () => triggerVibration(HAPTIC_PATTERNS.error.pattern, "error"),
  warning: () => triggerVibration(HAPTIC_PATTERNS.warning.pattern, "error"),

  // Extended pattern triggers
  preset: (preset: HapticPreset, category: keyof HapticCategorySettings = "ui") => {
    const pat = HAPTIC_PATTERNS[preset]?.pattern || [20];
    return triggerVibration(pat, category);
  },

  custom: (pattern: number[], category: keyof HapticCategorySettings = "ui") => {
    return triggerVibration(pattern, category);
  },

  shake: () => triggerVibration(HAPTIC_PATTERNS.warning.pattern, "shake"),
  timer: () => triggerVibration(HAPTIC_PATTERNS.wave.pattern, "timer"),
  gesture: () => triggerVibration(HAPTIC_PATTERNS.bump.pattern, "gesture"),

  stop: () => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(0);
      } catch {}
    }
  },

  isSupported: (): boolean => {
    return typeof navigator !== "undefined" && "vibrate" in navigator;
  },
};

// ─── React Hook ───────────────────────────────────────────────────────────────

export function useHapticSettings() {
  const [settings, setSettings] = useState<HapticSettings>(loadHapticSettings);

  useEffect(() => {
    const handler = (e: Event) => {
      setSettings((e as CustomEvent<HapticSettings>).detail);
    };
    window.addEventListener("haptic-settings-updated", handler as EventListener);
    return () => window.removeEventListener("haptic-settings-updated", handler as EventListener);
  }, []);

  const update = (patch: Partial<HapticSettings>) => {
    const next = {
      ...settings,
      ...patch,
      categories: patch.categories ? { ...settings.categories, ...patch.categories } : settings.categories,
    };
    setSettings(next);
    saveHapticSettings(next);
  };

  return { settings, update };
}
