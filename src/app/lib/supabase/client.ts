import { createClient } from "@supabase/supabase-js";

const env = import.meta.env as Record<string, string | undefined>;
const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_Attendx_nova_SUPABASE_URL || "";
const key = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_Attendx_nova_SUPABASE_ANON_KEY || "";

if (!url || !key) {
  console.warn("[v0] Supabase environment variables are not available.");
}

export const supabase = createClient(url || "https://placeholder.supabase.co", key || "placeholder-anon-key", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export type Student = {
  id: string;
  user_id: string;
  name: string;
  roll_no?: string | null;
  reg_no?: string | null;
  phone?: string | null;
  email?: string | null;
  hostel_status?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type AttendanceRecord = {
  id?: string;
  user_id: string;
  attendance_date: string;
  records: unknown;
  locked?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type UserProfile = Record<string, unknown> & { id: string };

export function requireSupabase<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export function subscribeToUserChanges(userId: string, onChange: () => void) {
  return supabase
    .channel(`attendx-user-${userId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "students", filter: `user_id=eq.${userId}` }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "attendance_records", filter: `user_id=eq.${userId}` }, onChange)
    .subscribe();
}

export async function unsubscribeFromUserChanges(channel: ReturnType<typeof supabase.channel>) {
  await supabase.removeChannel(channel);
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signUp(email: string, password: string, metadata: Record<string, unknown> = {}) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: metadata } });
  if (error) throw new Error(error.message);
  return data;
}

export async function updateAuthMetadata(metadata: Record<string, unknown>) {
  const { data, error } = await supabase.auth.updateUser({ data: metadata });
  if (error) throw new Error(error.message);
  return data.user;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw new Error(error.message);
}

export async function saveProfile(userId: string, profile: Record<string, unknown>) {
  const { data, error } = await supabase.from("profiles").upsert({ id: userId, ...profile }, { onConflict: "id" }).select().single();
  return requireSupabase({ data, error });
}

export async function getProfile(userId: string) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getStudents(userId: string) {
  const { data, error } = await supabase.from("students").select("*").eq("user_id", userId).order("created_at", { ascending: true });
  return requireSupabase({ data: data || [], error });
}

export async function createStudent(userId: string, student: Record<string, unknown>) {
  const { data, error } = await supabase.from("students").insert({ user_id: userId, ...student }).select().single();
  return requireSupabase({ data, error });
}

export async function updateStudent(id: string, userId: string, updates: Record<string, unknown>) {
  const { data, error } = await supabase.from("students").update(updates).eq("id", id).eq("user_id", userId).select().single();
  return requireSupabase({ data, error });
}

export async function deleteStudent(id: string, userId: string) {
  const { error } = await supabase.from("students").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function getAttendance(userId: string, date?: string) {
  let query = supabase.from("attendance_records").select("*").eq("user_id", userId).order("attendance_date", { ascending: false });
  if (date) query = query.eq("attendance_date", date);
  const { data, error } = await query;
  return requireSupabase({ data: data || [], error });
}

export async function saveAttendance(userId: string, date: string, records: unknown, locked = false) {
  const { data, error } = await supabase.from("attendance_records").upsert({ user_id: userId, attendance_date: date, records, locked }, { onConflict: "user_id,attendance_date" }).select().single();
  return requireSupabase({ data, error });
}

export async function deleteAttendance(userId: string, date: string) {
  const { error } = await supabase.from("attendance_records").delete().eq("user_id", userId).eq("attendance_date", date);
  if (error) throw new Error(error.message);
}

export async function saveSetup(userId: string, setup: Record<string, unknown>) {
  const { data, error } = await supabase.from("profiles").upsert({ id: userId, setup_data: setup }, { onConflict: "id" }).select().single();
  return requireSupabase({ data, error });
}

export async function getSetup(userId: string) {
  const profile = await getProfile(userId);
  return profile?.setup_data || null;
}

export const auth = { signIn, signUp, signOut, resetPassword, getCurrentUser, getSession, updateAuthMetadata };
export const profile = { get: getProfile, save: saveProfile };
export const students = { list: getStudents, create: createStudent, update: updateStudent, remove: deleteStudent };
export const attendance = { list: getAttendance, save: saveAttendance, remove: deleteAttendance };
export const setup = { get: getSetup, save: saveSetup };

export default supabase;
