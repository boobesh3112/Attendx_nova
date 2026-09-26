import { supabase, getCurrentUser, subscribeToUserChanges } from "./supabase/client";

export const OFFLINE_EVENT_NAME = "attendx_data_status";

export interface DataStoreStatus {
  isOffline: boolean;
  usingCache: boolean;
  syncPendingCount: number;
}

function status(isOffline = typeof navigator !== "undefined" && !navigator.onLine): DataStoreStatus {
  return { isOffline, usingCache: false, syncPendingCount: 0 };
}

function notify(isOffline = typeof navigator !== "undefined" && !navigator.onLine) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OFFLINE_EVENT_NAME, { detail: status(isOffline) }));
}

async function userId() {
  const user = await getCurrentUser();
  if (!user) throw new Error("You must be signed in to access application data.");
  return user.id;
}

function ensureOnline() {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    notify(true);
    throw new Error("You are offline. Reconnect and try again.");
  }
}

export function subscribeToDataChanges(onChange: () => void) {
  return getCurrentUser().then((user) => (user ? subscribeToUserChanges(user.id, onChange) : null));
}

export const dataStore = {
  async getUserProfile(id?: string) {
    const ownerId = id || (await userId());
    const { data, error } = await supabase.from("profiles").select("*").eq("id", ownerId).maybeSingle();
    if (error) throw new Error(error.message);
    return data || { id: ownerId };
  },

  async saveUserProfile(id: string, data: Record<string, unknown>) {
    ensureOnline();
    const ownerId = await userId();
    if (ownerId !== id) throw new Error("You can only update your own profile.");
    const { data: saved, error } = await supabase.from("profiles").upsert({ id, ...data }, { onConflict: "id" }).select().single();
    if (error) throw new Error(error.message);
    return saved;
  },

  async getStudents() {
    const id = await userId();
    const { data, error } = await supabase.from("students").select("*").eq("user_id", id).order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async saveStudents(students: Record<string, unknown>[]) {
    ensureOnline();
    const id = await userId();
    const rows = students.map((student) => ({ ...student, user_id: id }));
    const { data, error } = await supabase.from("students").upsert(rows).select();
    if (error) throw new Error(error.message);
    return data || [];
  },

  async addStudent(student: Record<string, unknown>) {
    ensureOnline();
    const id = await userId();
    const { data, error } = await supabase.from("students").insert({ ...student, user_id: id }).select().single();
    if (error) throw new Error(error.message);
    return this.getStudents();
  },

  async updateStudent(id: string, updates: Record<string, unknown>) {
    ensureOnline();
    const ownerId = await userId();
    const { error } = await supabase.from("students").update(updates).eq("id", id).eq("user_id", ownerId);
    if (error) throw new Error(error.message);
    return this.getStudents();
  },

  async deleteStudent(id: string) {
    ensureOnline();
    const ownerId = await userId();
    const { error } = await supabase.from("students").delete().eq("id", id).eq("user_id", ownerId);
    if (error) throw new Error(error.message);
    return this.getStudents();
  },

  async getAttendance(date?: string) {
    const id = await userId();
    let query = supabase.from("attendance_records").select("*").eq("user_id", id).order("attendance_date", { ascending: false });
    if (date) query = query.eq("attendance_date", date);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (date) return data?.[0] || null;
    return (data || []).reduce((records: Record<string, unknown>, record: any) => {
      records[record.attendance_date] = record;
      return records;
    }, {});
  },

  async saveAttendance(date: string, data: Record<string, unknown>) {
    ensureOnline();
    const id = await userId();
    const { data: saved, error } = await supabase.from("attendance_records").upsert({ user_id: id, attendance_date: date, records: data.records ?? data, locked: Boolean(data.locked) }, { onConflict: "user_id,attendance_date" }).select().single();
    if (error) throw new Error(error.message);
    return saved;
  },

  async deleteAttendance(date: string) {
    ensureOnline();
    const id = await userId();
    const { error } = await supabase.from("attendance_records").delete().eq("user_id", id).eq("attendance_date", date);
    if (error) throw new Error(error.message);
  },

  async getSetupData() {
    const profile = await this.getUserProfile();
    return profile?.setup_data || {};
  },

  async saveSetupData(data: Record<string, unknown>) {
    ensureOnline();
    const id = await userId();
    const { data: saved, error } = await supabase.from("profiles").upsert({ id, setup_data: data }, { onConflict: "id" }).select().single();
    if (error) throw new Error(error.message);
    return saved;
  },
};

export { subscribeToUserChanges };
notify();
