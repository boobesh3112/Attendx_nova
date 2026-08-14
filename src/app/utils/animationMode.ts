import { useState, useEffect } from "react";

export type AnimationMode = "off" | "balanced" | "high";

/**
 * Single source of truth for animation level.
 * Uses "animationLevel" as the localStorage key throughout the app.
 * (Previously "animationMode" — migrates automatically on first read.)
 */
const KEY = "animationLevel";
const LEGACY_KEY = "animationMode";
const ANIMATED_ICONS_KEY = "animatedIconsOptionEnabled";
const DEFAULT: AnimationMode = "balanced";

class AnimationModeManager {
  private _mode: AnimationMode = DEFAULT;
  private _animatedIcons: boolean = true;
  private listeners: Set<(mode: AnimationMode, animatedIcons: boolean) => void> = new Set();

  constructor() {
    try {
      // Check new key first, then migrate from legacy key
      let saved = localStorage.getItem(KEY) as AnimationMode | null;
      if (!saved || !["off", "balanced", "high"].includes(saved)) {
        const legacy = localStorage.getItem(LEGACY_KEY) as AnimationMode | null;
        if (legacy && ["off", "balanced", "high"].includes(legacy)) {
          saved = legacy;
          localStorage.setItem(KEY, saved); // migrate
          localStorage.removeItem(LEGACY_KEY);
        }
      }
      if (saved && ["off", "balanced", "high"].includes(saved)) {
        this._mode = saved;
      }

      const savedIcons = localStorage.getItem(ANIMATED_ICONS_KEY);
      if (savedIcons !== null) {
        this._animatedIcons = JSON.parse(savedIcons) === true;
      }
    } catch {}
  }

  get mode(): AnimationMode { return this._mode; }

  get animatedIcons(): boolean {
    return this._animatedIcons && this._mode !== "off";
  }

  get rawAnimatedIcons(): boolean {
    return this._animatedIcons;
  }

  set(mode: AnimationMode) {
    this._mode = mode;
    try {
      localStorage.setItem(KEY, mode);
      localStorage.removeItem(LEGACY_KEY); // remove stale key if present
    } catch {}
    this.notify();
  }

  setAnimatedIcons(enabled: boolean) {
    this._animatedIcons = enabled;
    try {
      localStorage.setItem(ANIMATED_ICONS_KEY, JSON.stringify(enabled));
    } catch {}
    this.notify();
  }

  private notify() {
    this.listeners.forEach(l => l(this._mode, this._animatedIcons));
  }

  subscribe(listener: (mode: AnimationMode, animatedIcons: boolean) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  get sparkEnabled():  boolean { return this._mode === "high"; }
  get iconsEnabled():  boolean { return this.animatedIcons;  }
  get dockEnabled():   boolean { return this._mode === "high"; }
  get isHigh():        boolean { return this._mode === "high"; }
  get isBalanced():    boolean { return this._mode === "balanced" || this._mode === "high"; }
  get isOff():         boolean { return this._mode === "off";  }
}

export const animationMode = new AnimationModeManager();

/**
 * React hook to read and update the Animated Icons setting.
 * Triggers re-renders whenever the setting changes globally.
 */
export function useAnimatedIcons(): [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(() => animationMode.animatedIcons);

  useEffect(() => {
    setEnabled(animationMode.animatedIcons);
    const unsub = animationMode.subscribe(() => {
      setEnabled(animationMode.animatedIcons);
    });
    return unsub;
  }, []);

  const update = (val: boolean) => {
    animationMode.setAnimatedIcons(val);
  };

  return [enabled, update];
}

/**
 * Convenience helper — used by all components that gate animations.
 * Returns the current mode from the manager (always fresh, never stale).
 */
export function getAnimLevel(): AnimationMode {
  return animationMode.mode;
}

/** True when the OS requests reduced motion — always honour this regardless of app setting */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** Effective animation level: respects both user preference and OS setting */
export function effectiveAnimLevel(): AnimationMode {
  if (prefersReducedMotion()) return "off";
  return animationMode.mode;
}

