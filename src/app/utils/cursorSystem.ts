/**
 * cursorSystem — Custom Cursor Management Utility
 *
 * Manages the active custom cursor style selection across AttendX Nova.
 * Supports 5 distinct animated cursor types:
 *   1. "default"   - Default Trail (Glowing purple dot & spring trail)
 *   2. "crosshair" - Cyber Target (Sci-fi rotating crosshair reticle)
 *   3. "aurora"    - Aurora Comet (Shimmering star with drifting stardust)
 *   4. "halo"      - Neon Halo (Dual counter-rotating neon rings)
 *   5. "galaxy"    - Orbital Galaxy (Gravitational core with orbiting satellite mini-orbs)
 */

import { useState, useEffect } from "react";

export type CursorType = "default" | "crosshair" | "aurora" | "halo" | "galaxy";

export interface CursorOption {
  id: CursorType;
  name: string;
  emoji: string;
  desc: string;
  badge: string;
  colors: string[];
}

export const CURSOR_OPTIONS: CursorOption[] = [
  {
    id: "default",
    name: "Default Trail",
    emoji: "🔮",
    desc: "Glowing purple dot with spring trail & hover expansion ring",
    badge: "Classic",
    colors: ["#a78bfa", "#f472b6"],
  },
  {
    id: "crosshair",
    name: "Cyber Target",
    emoji: "🎯",
    desc: "Sci-fi target crosshair with rotating ring & laser reticles",
    badge: "Futuristic",
    colors: ["#38bdf8", "#818cf8"],
  },
  {
    id: "aurora",
    name: "Aurora Comet",
    emoji: "✨",
    desc: "Shimmering star cursor with floating multi-color stardust particles",
    badge: "Magical",
    colors: ["#34d399", "#a78bfa"],
  },
  {
    id: "halo",
    name: "Neon Halo",
    emoji: "💫",
    desc: "Pulsing double cyan & magenta rings with orbital rotation",
    badge: "Neon",
    colors: ["#06b6d4", "#ec4899"],
  },
  {
    id: "galaxy",
    name: "Orbital Galaxy",
    emoji: "🌌",
    desc: "Gravitational core orb with 3 spinning satellite particles",
    badge: "Cosmic",
    colors: ["#fbbf24", "#f472b6"],
  },
];

const STORAGE_KEY = "attendx_cursor_type";
const EVENT_NAME = "attendx_cursor_change";

export const cursorSystem = {
  get(): CursorType {
    if (typeof window === "undefined") return "default";
    const val = localStorage.getItem(STORAGE_KEY) as CursorType;
    if (val && CURSOR_OPTIONS.some((o) => o.id === val)) {
      return val;
    }
    return "default";
  },

  set(type: CursorType) {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, type);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: type }));
  },
};

export function useCursorType(): [CursorType, (type: CursorType) => void] {
  const [current, setCurrent] = useState<CursorType>(() => cursorSystem.get());

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<CursorType>;
      if (customEvent.detail) {
        setCurrent(customEvent.detail);
      } else {
        setCurrent(cursorSystem.get());
      }
    };
    window.addEventListener(EVENT_NAME, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const update = (type: CursorType) => {
    cursorSystem.set(type);
    setCurrent(type);
  };

  return [current, update];
}
