/**
 * Pin / Star / Favorites system.
 *
 * Items can be of any type: student, faculty, timetable-period, etc.
 * Dispatches "favorites-updated" CustomEvent on every write.
 */

export type FavoriteType = "student" | "faculty" | "period" | "page";

export interface FavoriteItem {
  id: string;
  type: FavoriteType;
  label: string;           // display name
  sublabel?: string;       // secondary info (department, class, etc.)
  href?: string;           // optional deep-link path
  pinned: boolean;
  starred: boolean;
  addedAt: string;
}

const KEY = "attendx_favorites";

function load(): FavoriteItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function save(list: FavoriteItem[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("favorites-updated", { detail: list }));
  } catch {}
}

export const favorites = {
  getAll(): FavoriteItem[] { return load(); },
  getPinned(): FavoriteItem[] { return load().filter(f => f.pinned); },
  getStarred(): FavoriteItem[] { return load().filter(f => f.starred); },

  add(item: Omit<FavoriteItem, "addedAt">): FavoriteItem {
    const list = load();
    const existing = list.find(f => f.id === item.id && f.type === item.type);
    if (existing) return existing;
    const entry: FavoriteItem = { ...item, addedAt: new Date().toISOString() };
    save([...list, entry]);
    return entry;
  },

  remove(id: string, type: FavoriteType): void {
    save(load().filter(f => !(f.id === id && f.type === type)));
  },

  togglePin(id: string, type: FavoriteType): void {
    const list = load();
    const idx = list.findIndex(f => f.id === id && f.type === type);
    if (idx === -1) return;
    list[idx] = { ...list[idx], pinned: !list[idx].pinned };
    save(list);
  },

  toggleStar(id: string, type: FavoriteType): void {
    const list = load();
    const idx = list.findIndex(f => f.id === id && f.type === type);
    if (idx === -1) return;
    list[idx] = { ...list[idx], starred: !list[idx].starred };
    save(list);
  },

  isStarred(id: string, type: FavoriteType): boolean {
    return load().some(f => f.id === id && f.type === type && f.starred);
  },

  isPinned(id: string, type: FavoriteType): boolean {
    return load().some(f => f.id === id && f.type === type && f.pinned);
  },
};

// React hook
import { useState, useEffect } from "react";
export function useFavorites() {
  const [list, setList] = useState<FavoriteItem[]>(() => favorites.getAll());
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<FavoriteItem[]>).detail;
      setList(Array.isArray(detail) ? detail : []);
    };
    window.addEventListener("favorites-updated", handler as EventListener);
    return () => window.removeEventListener("favorites-updated", handler as EventListener);
  }, []);
  return list;
}
