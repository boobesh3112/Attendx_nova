import { dataStore } from "../lib/dataStore";
import { getCurrentUser } from "../lib/supabase/client";

// Safe localStorage access (guards against SSR / build-time access)
const isBrowser = typeof window !== "undefined";

const ls = {
  get: (key: string): string | null => {
    if (!isBrowser) return null;
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set: (key: string, value: string): void => {
    if (!isBrowser) return;
    try { localStorage.setItem(key, value); } catch { /* quota exceeded, ignore */ }
  },
  remove: (key: string): void => {
    if (!isBrowser) return;
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

function syncIfAuthenticated(operation: () => Promise<unknown>): void {
  void getCurrentUser().then((user) => {
    if (user) return operation().catch((error) => console.warn("[storage] Supabase sync failed:", error));
  });
}

const parse = <T>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    const result = JSON.parse(raw);
    return result != null ? (result as T) : fallback;
  } catch { return fallback; }
};

export const storage = {
  // ── Students ──────────────────────────────────────────────────────────────
  getStudents: (): any[] => {
    const result = parse<any>(ls.get("students"), []);
    return Array.isArray(result) ? result : [];
  },

  saveStudents: (students: any[]): void => {
    ls.set("students", JSON.stringify(students));
    syncIfAuthenticated(() => dataStore.saveStudents(students));
  },

  addStudent: (student: any): any[] => {
    const students = storage.getStudents();
    const newStudent = { ...student, id: student.id || Date.now().toString() };
    students.push(newStudent);
    ls.set("students", JSON.stringify(students));
    syncIfAuthenticated(() => dataStore.addStudent(newStudent));
    return students;
  },

  updateStudent: (id: string, updates: any): any[] => {
    const students = storage.getStudents();
    const idx = students.findIndex((s: any) => s.id === id);
    if (idx !== -1) {
      students[idx] = { ...students[idx], ...updates };
      ls.set("students", JSON.stringify(students));
      syncIfAuthenticated(() => dataStore.updateStudent(id, updates));
    }
    return students;
  },

  deleteStudent: (id: string): any[] => {
    const filtered = storage.getStudents().filter((s: any) => s.id !== id);
    ls.set("students", JSON.stringify(filtered));
    syncIfAuthenticated(() => dataStore.deleteStudent(id));
    return filtered;
  },

  // ── Attendance ────────────────────────────────────────────────────────────
  getAttendance: (date?: string): any => {
    const result = parse<any>(ls.get("attendanceRecords"), {});
    const records = (result && typeof result === "object" && !Array.isArray(result)) ? result : {};
    return date ? (records[date] ?? {}) : records;
  },

  saveAttendance: (date: string, data: any): void => {
    const records = storage.getAttendance();
    const payload = { ...data, locked: true, savedAt: new Date().toISOString() };
    records[date] = payload;
    ls.set("attendanceRecords", JSON.stringify(records));
    syncIfAuthenticated(() => dataStore.saveAttendance(date, payload));
  },

  unlockAttendance: (date: string): void => {
    const records = storage.getAttendance();
    if (records[date]) {
      records[date].locked = false;
      ls.set("attendanceRecords", JSON.stringify(records));
      dataStore.saveAttendance(date, records[date]).catch((err) => console.warn("[storage] Firestore unlock error:", err));
    }
  },

  // ── Backup / Restore ──────────────────────────────────────────────────────
  createBackup: (): string => {
    const backup = {
      students: storage.getStudents(),
      attendance: storage.getAttendance(),
      setup: parse(ls.get("setupData"), {}),
      user: parse(ls.get("user"), {}),
      timestamp: new Date().toISOString(),
    };
    return JSON.stringify(backup);
  },

  restoreBackup: (backupString: string): boolean => {
    try {
      const backup = JSON.parse(backupString);
      ls.set("students", JSON.stringify(backup.students ?? []));
      ls.set("attendanceRecords", JSON.stringify(backup.attendance ?? {}));
      ls.set("setupData", JSON.stringify(backup.setup ?? {}));
      if (backup.user) ls.set("user", JSON.stringify(backup.user));
      return true;
    } catch (err) {
      console.error("Restore failed:", err);
      return false;
    }
  },

  // ── Settings ──────────────────────────────────────────────────────────────
  getUser: (): any => {
    return parse<any>(ls.get("user"), null);
  },

  setUser: (user: any): void => {
    ls.set("user", JSON.stringify(user));
  },

  getSetting: <T>(key: string, defaultValue: T): T => {
    const raw = ls.get(key);
    if (raw === null) return defaultValue;
    try { return JSON.parse(raw) as T; } catch { return defaultValue; }
  },

  setSetting: (key: string, value: any): void => {
    ls.set(key, JSON.stringify(value));
  },
};
