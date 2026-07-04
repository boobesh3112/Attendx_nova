/**
 * Faculty Storage — single source of truth for all faculty data in AttendX.
 *
 * Persists to localStorage under "attendx_faculty".
 * Dispatches "faculty-updated" CustomEvent on every write so React hooks
 * can reactively sync without polling.
 */

import { useState, useEffect } from "react";

// ─── Data Model ───────────────────────────────────────────────────────────────

export interface Faculty {
  id: string;
  name: string;
  gender: "Male" | "Female" | "Other";
  title: "Sir" | "Mam" | "Dr." | "Prof.";
  department: string;
  designation: string;
  profilePhoto?: string;
  phone?: string;
  email?: string;
  staffCode?: string;
  subjects: string[];
  isClassAdvisor: boolean;
  assignedClasses: string[];
  notes?: string;
  status: "Active" | "Inactive";
  dateAdded: string;
  lastUpdated: string;
}

export type FacultyInput = Omit<Faculty, "id" | "dateAdded" | "lastUpdated">;

const STORAGE_KEY = "attendx_faculty";

// ─── Internal helpers ─────────────────────────────────────────────────────────

function uid(): string {
  return `fac_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function ts(): string {
  return new Date().toISOString();
}

function load(): Faculty[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist(list: Faculty[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("faculty-updated", { detail: list }));
  } catch (e) {
    console.error("[facultyStorage] save failed:", e);
  }
}

// ─── CRUD API ─────────────────────────────────────────────────────────────────

export const facultyStorage = {
  getAll(): Faculty[] {
    return load();
  },

  getActive(): Faculty[] {
    return load().filter((f) => f.status === "Active");
  },

  getById(id: string): Faculty | undefined {
    return load().find((f) => f.id === id);
  },

  getBySubject(subject: string): Faculty[] {
    const q = subject.toLowerCase();
    return load().filter((f) =>
      f.subjects.some((s) => s.toLowerCase().includes(q))
    );
  },

  getByClass(className: string): Faculty[] {
    const q = className.toLowerCase();
    return load().filter((f) =>
      f.assignedClasses.some((c) => c.toLowerCase().includes(q))
    );
  },

  search(query: string): Faculty[] {
    const q = query.toLowerCase().trim();
    if (!q) return load();
    return load().filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.email?.toLowerCase().includes(q) ||
        f.staffCode?.toLowerCase().includes(q) ||
        f.designation.toLowerCase().includes(q) ||
        f.subjects.some((s) => s.toLowerCase().includes(q))
    );
  },

  add(input: FacultyInput): Faculty {
    const list = load();
    if (input.email) {
      const dup = list.find(
        (f) => f.email?.toLowerCase() === input.email!.toLowerCase()
      );
      if (dup) throw new Error("A faculty member with this email already exists.");
    }
    const faculty: Faculty = { ...input, id: uid(), dateAdded: ts(), lastUpdated: ts() };
    persist([...list, faculty]);
    return faculty;
  },

  update(id: string, patch: Partial<FacultyInput>): Faculty {
    const list = load();
    const idx = list.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error(`Faculty ${id} not found.`);
    if (patch.email) {
      const dup = list.find(
        (f) => f.id !== id && f.email?.toLowerCase() === patch.email!.toLowerCase()
      );
      if (dup) throw new Error("Another faculty member with this email already exists.");
    }
    list[idx] = { ...list[idx], ...patch, id, lastUpdated: ts() };
    persist(list);
    return list[idx];
  },

  delete(id: string): void {
    persist(load().filter((f) => f.id !== id));
  },

  toggleStatus(id: string): Faculty {
    const list = load();
    const idx = list.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error(`Faculty ${id} not found.`);
    list[idx] = {
      ...list[idx],
      status: list[idx].status === "Active" ? "Inactive" : "Active",
      lastUpdated: ts(),
    };
    persist(list);
    return list[idx];
  },

  /** Best-effort name resolution from legacy plain-text timetable entries */
  resolveByName(name: string): Faculty | undefined {
    if (!name) return undefined;
    const q = name.toLowerCase().trim();
    return load().find((f) => f.name.toLowerCase().includes(q));
  },

  displayName(f: Faculty): string {
    return `${f.title} ${f.name}`;
  },

  count():       number { return load().length; },
  countActive(): number { return load().filter((f) => f.status === "Active").length; },
};

// ─── React hook ───────────────────────────────────────────────────────────────

/** Re-renders whenever any faculty write occurs (cross-component reactive) */
export function useFaculty() {
  const [list, setList] = useState<Faculty[]>(() => facultyStorage.getAll());

  useEffect(() => {
    const handler = (e: Event) => {
      setList((e as CustomEvent<Faculty[]>).detail);
    };
    window.addEventListener("faculty-updated", handler as EventListener);
    return () => window.removeEventListener("faculty-updated", handler as EventListener);
  }, []);

  return list;
}
