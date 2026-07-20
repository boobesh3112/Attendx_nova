/**
 * Push Notifications — AttendX
 *
 * Wraps Firebase Cloud Messaging for in-app + background notifications.
 * All public functions are safe to call unconditionally — they silently
 * no-op when notifications are disabled or Firebase is not configured.
 *
 * localStorage keys used:
 *   "notifications_enabled"  "true" | "false"
 *   "fcm_token"              FCM registration token (string)
 */

import { getToken, onMessage } from "firebase/messaging";
import { messaging, firebaseConfig, isConfigured } from "../../firebase";

// ─── Storage keys ─────────────────────────────────────────────────────────────

const ENABLED_KEY = "notifications_enabled";
const TOKEN_KEY   = "fcm_token";

// ─── State helpers ────────────────────────────────────────────────────────────

export function isNotificationsEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === "true";
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function isBrowserSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function getPermissionState(): NotificationPermission | "unsupported" {
  if (!isBrowserSupported()) return "unsupported";
  return Notification.permission;
}

// ─── Enable / Disable ─────────────────────────────────────────────────────────

/**
 * Request notification permission and obtain an FCM token.
 * Returns { success, token?, error? }
 */
export async function enableNotifications(): Promise<{
  success: boolean;
  token?: string;
  error?: string;
}> {
  if (!isBrowserSupported()) {
    return { success: false, error: "Your browser does not support push notifications." };
  }

  if (!isConfigured) {
    // Firebase not configured — show local notifications only
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      localStorage.setItem(ENABLED_KEY, "true");
      localStorage.removeItem(TOKEN_KEY);
      return { success: true };
    }
    return { success: false, error: permissionError(perm) };
  }

  if (!messaging) {
    return { success: false, error: "Messaging service is not available." };
  }

  try {
    // Request browser permission
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { success: false, error: permissionError(permission) };
    }

    // Register service worker
    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
      { scope: "/" }
    );

    // Get FCM token
    const token = await getToken(messaging, {
      vapidKey:           firebaseConfig.vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      return { success: false, error: "Failed to obtain notification token. Try again." };
    }

    localStorage.setItem(TOKEN_KEY,   token);
    localStorage.setItem(ENABLED_KEY, "true");

    // Listen for foreground messages
    setupForegroundListener();

    return { success: true, token };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to enable notifications.";
    return { success: false, error: msg };
  }
}

export function disableNotifications(): void {
  localStorage.setItem(ENABLED_KEY, "false");
  localStorage.removeItem(TOKEN_KEY);
}

// ─── Foreground message listener ──────────────────────────────────────────────

let foregroundListenerActive = false;

function setupForegroundListener(): void {
  if (!messaging || foregroundListenerActive) return;
  foregroundListenerActive = true;
  onMessage(messaging, (payload) => {
    const { title, body } = payload.notification ?? {};
    if (title && Notification.permission === "granted") {
      new Notification(title, {
        body:  body ?? "",
        icon:  "/favicon.ico",
        badge: "/favicon.ico",
      });
    }
  });
}

// ─── Internal show helper ─────────────────────────────────────────────────────

function show(title: string, body: string, tag?: string): void {
  if (!isNotificationsEnabled()) return;
  if (Notification.permission !== "granted") return;

  try {
    // Use service worker notification if available (supports actions + badge)
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, {
          body,
          icon:  "/favicon.ico",
          badge: "/favicon.ico",
          tag:   tag ?? "attendx",
        });
      });
    } else {
      new Notification(title, { body, icon: "/favicon.ico" });
    }
  } catch {
    // Silently ignore — e.g. notification blocked mid-session
  }
}

// ─── Notification types ───────────────────────────────────────────────────────

/** Fired after a student's attendance is marked. */
export function notifyAttendanceMarked(subject: string, status: string): void {
  const emoji =
    status.toLowerCase() === "present" ? "✅" :
    status.toLowerCase() === "absent"  ? "❌" : "📋";
  show(
    `Attendance Marked ${emoji}`,
    `Your attendance for ${subject} has been marked ${status}.`,
    "attendance-marked"
  );
}

/** Fired when a student's attendance drops below threshold. */
export function notifyLowAttendance(subject: string, percentage: number): void {
  show(
    "Low Attendance Warning ⚠️",
    `Your attendance in ${subject} is ${percentage}% — below the 75% minimum.`,
    "low-attendance"
  );
}

/** Fired 10 minutes before a class begins. */
export function notifyUpcomingClass(subject: string, time: string, room?: string): void {
  const roomText = room ? ` — Room ${room}` : "";
  show(
    "Upcoming Class 📚",
    `${subject} starts at ${time}${roomText}.`,
    "upcoming-class"
  );
}

/** End-of-day attendance summary. */
export function notifyDailySummary(present: number, total: number): void {
  const pct = total > 0 ? Math.round((present / total) * 100) : 0;
  show(
    "Daily Summary 📊",
    `Today: ${present}/${total} classes attended — ${pct}% attendance.`,
    "daily-summary"
  );
}

/** Fired when a student maintains a consecutive attendance streak. */
export function notifyStreak(days: number): void {
  show(
    "Attendance Streak 🔥",
    `Amazing! You have attended all classes for ${days} day${days !== 1 ? "s" : ""} straight.`,
    "streak"
  );
}

/** Generic class reminder. */
export function notifyClassReminder(subject?: string): void {
  const subText = subject ? ` (${subject})` : "";
  show(
    "Class Starting Soon ⏰",
    `Your next class${subText} begins in 5 minutes.`,
    "reminder"
  );
}

/** Bundle export for convenience. */
export const pushNotifications = {
  isEnabled:              isNotificationsEnabled,
  enable:                 enableNotifications,
  disable:                disableNotifications,
  isBrowserSupported,
  getPermissionState,
  notifyAttendanceMarked,
  notifyLowAttendance,
  notifyUpcomingClass,
  notifyDailySummary,
  notifyStreak,
  notifyClassReminder,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function permissionError(state: NotificationPermission): string {
  if (state === "denied") {
    return "Notifications are blocked. Please allow them in your browser settings and try again.";
  }
  return "Notification permission was not granted.";
}
