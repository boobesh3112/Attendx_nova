export type TimePeriod = "morning" | "afternoon" | "evening" | "night";

export interface DynamicThemeConfig {
  period: TimePeriod;
  label: string;
  timeRange: string;
  emoji: string;
  accent1: string;
  accent2: string;
  glow: string;
  overlayColor: string;
  overlayOpacity: number;
  particleColor: string;
  greeting: string;
  ambientDesc: string;
}

const CONFIGS: Record<TimePeriod, DynamicThemeConfig> = {
  morning: {
    period: "morning",
    label: "Morning",
    timeRange: "6:00 – 12:00",
    emoji: "☀️",
    accent1: "#fbbf24",
    accent2: "#f97316",
    glow: "rgba(251,191,36,0.25)",
    overlayColor: "rgba(253,186,116,0.06)",
    overlayOpacity: 0.06,
    particleColor: "#fde68a",
    greeting: "Good Morning",
    ambientDesc: "Warm sunrise gradient",
  },
  afternoon: {
    period: "afternoon",
    label: "Afternoon",
    timeRange: "12:00 – 17:00",
    emoji: "🌤",
    accent1: "#38bdf8",
    accent2: "#06b6d4",
    glow: "rgba(56,189,248,0.22)",
    overlayColor: "rgba(56,189,248,0.05)",
    overlayOpacity: 0.05,
    particleColor: "#bae6fd",
    greeting: "Good Afternoon",
    ambientDesc: "Bright sky blue tones",
  },
  evening: {
    period: "evening",
    label: "Evening",
    timeRange: "17:00 – 21:00",
    emoji: "🌇",
    accent1: "#f97316",
    accent2: "#a855f7",
    glow: "rgba(249,115,22,0.28)",
    overlayColor: "rgba(249,115,22,0.07)",
    overlayOpacity: 0.07,
    particleColor: "#fed7aa",
    greeting: "Good Evening",
    ambientDesc: "Warm sunset gradients",
  },
  night: {
    period: "night",
    label: "Night",
    timeRange: "21:00 – 6:00",
    emoji: "🌙",
    accent1: "#818cf8",
    accent2: "#6366f1",
    glow: "rgba(99,102,241,0.3)",
    overlayColor: "rgba(15,10,40,0.12)",
    overlayOpacity: 0.12,
    particleColor: "#c7d2fe",
    greeting: "Good Night",
    ambientDesc: "Night sky with stars",
  },
};

export function getCurrentPeriod(hour?: number): TimePeriod {
  const h = hour ?? new Date().getHours();
  if (h >= 6 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export function getDynamicConfig(period?: TimePeriod): DynamicThemeConfig {
  return CONFIGS[period ?? getCurrentPeriod()];
}

export function getAllConfigs(): DynamicThemeConfig[] {
  return Object.values(CONFIGS);
}

// ── Standalone Dynamic Mode flag (independent of ThemeMode) ──────────────────

const DYNAMIC_KEY = "attendx_dynamic_mode";

export function isDynamicModeEnabled(): boolean {
  try { return localStorage.getItem(DYNAMIC_KEY) === "true"; } catch { return false; }
}

export function setDynamicModeEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(DYNAMIC_KEY, "true");
    } else {
      localStorage.removeItem(DYNAMIC_KEY);
    }
    window.dispatchEvent(new CustomEvent("dynamic-mode-changed", { detail: enabled }));
    if (enabled) injectDynamicThemeProps(getCurrentPeriod());
    else removeDynamicThemeProps();
  } catch {}
}

// ── CSS injection ─────────────────────────────────────────────────────────────

const CSS_PROP_ID = "attendx-dynamic-theme-props";

export function injectDynamicThemeProps(period: TimePeriod): void {
  const cfg = CONFIGS[period];
  let el = document.getElementById(CSS_PROP_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = CSS_PROP_ID;
    document.head.appendChild(el);
  }
  el.textContent = `
    :root {
      --dynamic-accent-1: ${cfg.accent1};
      --dynamic-accent-2: ${cfg.accent2};
      --dynamic-glow: ${cfg.glow};
      --dynamic-overlay: ${cfg.overlayColor};
      --dynamic-particle: ${cfg.particleColor};
    }
  `;
  document.documentElement.setAttribute("data-time-period", period);
}

export function removeDynamicThemeProps(): void {
  const el = document.getElementById(CSS_PROP_ID);
  if (el) el.remove();
  document.documentElement.removeAttribute("data-time-period");
}
