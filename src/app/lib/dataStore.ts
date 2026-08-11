/**
 * dataStore.ts — AttendX Nova Unified Data Access Layer
 * 
 * Provides transparent read/write operations with:
 *   1. Primary Firestore persistence
 *   2. Automatic localStorage fallback mirroring
 *   3. Offline detection and sync queue with last-write-wins timestamp conflict resolution
 *   4. Event notifications for UI offline/cache status indicators
 */

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { storage } from "../utils/storage";

// Event for UI offline status banner
export const OFFLINE_EVENT_NAME = "attendx_offline_cache_used";

export interface DataStoreStatus {
  isOffline: boolean;
  usingCache: boolean;
  syncPendingCount: number;
}

let isOfflineMode = typeof navigator !== "undefined" ? !navigator.onLine : false;
let cacheUsedFlag = false;

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    isOfflineMode = false;
    notifyStatusChange();
    syncOfflineQueue();
  });
  window.addEventListener("offline", () => {
    isOfflineMode = true;
    notifyStatusChange();
  });
}

function notifyStatusChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(OFFLINE_EVENT_NAME, {
        detail: {
          isOffline: isOfflineMode,
          usingCache: cacheUsedFlag,
          syncPendingCount: getOfflineQueue().length,
        },
      })
    );
  }
}

// ── Offline Queue Management ──────────────────────────────────────────────────
const QUEUE_KEY = "attendx_offline_sync_queue";

export interface SyncItem {
  id: string;
  type: "attendance" | "student" | "user" | "setup";
  payload: any;
  timestamp: number;
}

function getOfflineQueue(): SyncItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addToOfflineQueue(item: Omit<SyncItem, "timestamp">) {
  const queue = getOfflineQueue();
  const newItem: SyncItem = { ...item, timestamp: Date.now() };
  queue.push(newItem);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  notifyStatusChange();
}

function clearOfflineQueue() {
  localStorage.removeItem(QUEUE_KEY);
  notifyStatusChange();
}

/**
 * Reconnect Sync — Process offline items with Last-Write-Wins conflict resolution
 */
export async function syncOfflineQueue() {
  if (!navigator.onLine) return;
  const queue = getOfflineQueue();
  if (!queue.length) return;

  console.log(`[DataStore] Syncing ${queue.length} offline queued items to Firestore...`);

  const remaining: SyncItem[] = [];

  for (const item of queue) {
    try {
      if (item.type === "attendance") {
        const { date, data } = item.payload;
        const ref = doc(db, "classes", data.classId || "default_class", "attendance", date);
        const snapshot = await getDoc(ref);

        if (snapshot.exists()) {
          const remoteData = snapshot.data();
          const remoteTs = remoteData.updatedAt?.toMillis?.() || new Date(remoteData.savedAt || 0).getTime();
          if (remoteTs > item.timestamp) {
            console.warn(`[DataStore Sync Conflict] Remote attendance for ${date} is newer. Keeping remote.`);
            continue; // Remote wins
          }
        }
        await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
      } else if (item.type === "student") {
        const { id, data, isDelete } = item.payload;
        const ref = doc(db, "students", id);
        if (isDelete) {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
        }
      } else if (item.type === "user") {
        const { userId, data } = item.payload;
        const ref = doc(db, "users", userId);
        await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
      } else if (item.type === "setup") {
        const ref = doc(db, "classes", "default_class");
        await setDoc(ref, { ...item.payload, updatedAt: serverTimestamp() }, { merge: true });
      }
    } catch (err) {
      console.error("[DataStore Sync Failed] Item:", item, err);
      remaining.push(item);
    }
  }

  if (remaining.length > 0) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  } else {
    clearOfflineQueue();
    console.log("[DataStore Sync] All offline queued updates successfully pushed to Firestore!");
  }
}

// ── API Methods ──────────────────────────────────────────────────────────────

export const dataStore = {
  // ── USER PROFILE ──
  async getUserProfile(userId: string): Promise<any> {
    try {
      if (!navigator.onLine) throw new Error("Offline");
      const ref = doc(db, "users", userId);
      const snapshot = await getDoc(ref);
      if (snapshot.exists()) {
        const data = snapshot.data();
        localStorage.setItem("user", JSON.stringify(data));
        return data;
      }
    } catch (err) {
      cacheUsedFlag = true;
      notifyStatusChange();
    }
    // Fallback to localStorage
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  },

  async saveUserProfile(userId: string, data: any): Promise<void> {
    // 1. Local mirror
    const existing = (() => { try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; } })();
    const updated = { ...existing, ...data, id: userId };
    localStorage.setItem("user", JSON.stringify(updated));

    // 2. Firestore write or queue
    if (navigator.onLine) {
      try {
        const ref = doc(db, "users", userId);
        await setDoc(ref, { ...updated, updatedAt: serverTimestamp() }, { merge: true });
        return;
      } catch (err) {
        console.warn("Firestore write failed, queueing offline user update:", err);
      }
    }
    addToOfflineQueue({ id: userId, type: "user", payload: { userId, data: updated } });
  },

  // ── STUDENTS ──
  async getStudents(): Promise<any[]> {
    try {
      if (!navigator.onLine) throw new Error("Offline");
      const colRef = collection(db, "students");
      const snapshot = await getDocs(colRef);
      if (!snapshot.empty) {
        const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        storage.saveStudents(list);
        return list;
      }
    } catch (err) {
      cacheUsedFlag = true;
      notifyStatusChange();
    }
    return storage.getStudents();
  },

  async saveStudents(students: any[]): Promise<void> {
    storage.saveStudents(students);
    if (!navigator.onLine) {
      addToOfflineQueue({ id: "bulk_students", type: "student", payload: { students } });
      return;
    }
    try {
      for (const st of students) {
        const ref = doc(db, "students", st.id || Date.now().toString());
        await setDoc(ref, { ...st, updatedAt: serverTimestamp() }, { merge: true });
      }
    } catch (err) {
      console.warn("Firestore saveStudents failed, saved locally:", err);
    }
  },

  async addStudent(student: any): Promise<any[]> {
    const list = storage.addStudent(student);
    const newStudent = list[list.length - 1];
    if (navigator.onLine) {
      try {
        const ref = doc(db, "students", newStudent.id);
        await setDoc(ref, { ...newStudent, updatedAt: serverTimestamp() });
        return list;
      } catch (err) {
        console.warn("Failed to write new student to Firestore, queued offline:", err);
      }
    }
    addToOfflineQueue({ id: newStudent.id, type: "student", payload: { id: newStudent.id, data: newStudent } });
    return list;
  },

  async updateStudent(id: string, updates: any): Promise<any[]> {
    const list = storage.updateStudent(id, updates);
    const updatedStudent = list.find((s: any) => s.id === id);
    if (navigator.onLine && updatedStudent) {
      try {
        const ref = doc(db, "students", id);
        await setDoc(ref, { ...updatedStudent, updatedAt: serverTimestamp() }, { merge: true });
        return list;
      } catch (err) {
        console.warn("Failed to update student in Firestore, queued offline:", err);
      }
    }
    if (updatedStudent) {
      addToOfflineQueue({ id, type: "student", payload: { id, data: updatedStudent } });
    }
    return list;
  },

  async deleteStudent(id: string): Promise<any[]> {
    const list = storage.deleteStudent(id);
    if (navigator.onLine) {
      try {
        const ref = doc(db, "students", id);
        await deleteDoc(ref);
        return list;
      } catch (err) {
        console.warn("Failed to delete student in Firestore, queued offline:", err);
      }
    }
    addToOfflineQueue({ id, type: "student", payload: { id, isDelete: true } });
    return list;
  },

  // ── ATTENDANCE ──
  async getAttendance(date?: string): Promise<any> {
    try {
      if (!navigator.onLine) throw new Error("Offline");
      if (date) {
        const ref = doc(db, "classes", "default_class", "attendance", date);
        const snapshot = await getDoc(ref);
        if (snapshot.exists()) {
          const record = snapshot.data();
          const all = storage.getAttendance();
          all[date] = record;
          localStorage.setItem("attendanceRecords", JSON.stringify(all));
          return record;
        }
      } else {
        const colRef = collection(db, "classes", "default_class", "attendance");
        const snapshot = await getDocs(colRef);
        if (!snapshot.empty) {
          const records: Record<string, any> = {};
          snapshot.docs.forEach((d) => {
            records[d.id] = d.data();
          });
          localStorage.setItem("attendanceRecords", JSON.stringify(records));
          return records;
        }
      }
    } catch (err) {
      cacheUsedFlag = true;
      notifyStatusChange();
    }
    return storage.getAttendance(date);
  },

  async saveAttendance(date: string, data: any): Promise<void> {
    storage.saveAttendance(date, data);
    const record = storage.getAttendance(date);

    if (navigator.onLine) {
      try {
        const ref = doc(db, "classes", data.classId || "default_class", "attendance", date);
        await setDoc(ref, { ...record, updatedAt: serverTimestamp() }, { merge: true });
        return;
      } catch (err) {
        console.warn("Firestore saveAttendance failed, queueing offline item:", err);
      }
    }
    addToOfflineQueue({ id: date, type: "attendance", payload: { date, data: record } });
  },

  // ── SETUP & INSTITUTION DATA ──
  async getSetupData(): Promise<any> {
    try {
      if (!navigator.onLine) throw new Error("Offline");
      const ref = doc(db, "classes", "default_class");
      const snapshot = await getDoc(ref);
      if (snapshot.exists()) {
        const data = snapshot.data();
        localStorage.setItem("setupData", JSON.stringify(data));
        return data;
      }
    } catch (err) {
      cacheUsedFlag = true;
      notifyStatusChange();
    }
    try {
      return JSON.parse(localStorage.getItem("setupData") || "{}");
    } catch {
      return {};
    }
  },

  async saveSetupData(data: any): Promise<void> {
    localStorage.setItem("setupData", JSON.stringify(data));
    if (navigator.onLine) {
      try {
        const ref = doc(db, "classes", "default_class");
        await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
        return;
      } catch (err) {
        console.warn("Firestore saveSetupData failed, queueing offline update:", err);
      }
    }
    addToOfflineQueue({ id: "setupData", type: "setup", payload: data });
  },
};
