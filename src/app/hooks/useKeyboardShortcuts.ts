/**
 * useKeyboardShortcuts — registers global keyboard shortcuts.
 * All shortcuts are disabled when an input / textarea is focused.
 */
import { useEffect } from "react";
import { useNavigate } from "react-router";

export interface Shortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  description: string;
  action: () => void;
}

function isTyping(e: KeyboardEvent): boolean {
  const tag = (e.target as HTMLElement)?.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" ||
    (e.target as HTMLElement)?.isContentEditable;
}

export function useKeyboardShortcuts(shortcuts: Shortcut[]) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      for (const s of shortcuts) {
        const ctrl  = s.ctrl  ? (e.ctrlKey || e.metaKey) : !(e.ctrlKey || e.metaKey);
        const shift = s.shift ? e.shiftKey : !e.shiftKey;
        const alt   = s.alt   ? e.altKey   : !e.altKey;
        if (ctrl && shift && alt && e.key.toLowerCase() === s.key.toLowerCase()) {
          e.preventDefault();
          s.action();
          break;
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [shortcuts]);
}

/** App-wide navigation shortcuts (used in MainLayout) */
export const APP_SHORTCUTS = [
  { key: "h", description: "Go to Home",      category: "Navigation" },
  { key: "m", description: "Mark Attendance",  category: "Navigation" },
  { key: "t", description: "Timetable",        category: "Navigation" },
  { key: "s", description: "Students",         category: "Navigation" },
  { key: "f", description: "Faculty",          category: "Navigation" },
  { key: "p", description: "Profile",          category: "Navigation" },
  { key: "/", description: "Open Search",      category: "Actions"    },
  { key: "q", description: "Open AI Chat",     category: "Actions"    },
  { key: "?", description: "Help / Shortcuts", category: "Actions",  shift: true },
  { key: "Escape", description: "Close modal", category: "Actions"    },
] as const;
