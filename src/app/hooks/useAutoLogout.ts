import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router";

const SETTING_KEY = "autoLogoutTimeout";
export type LogoutTimeout = "5" | "10" | "15" | "30" | "60" | "never";

export function getAutoLogoutTimeout(): LogoutTimeout {
  try {
    const v = localStorage.getItem(SETTING_KEY) as LogoutTimeout | null;
    if (v && ["5", "10", "15", "30", "60", "never"].includes(v)) return v;
  } catch {}
  return "15";
}

export function setAutoLogoutTimeout(v: LogoutTimeout) {
  try { localStorage.setItem(SETTING_KEY, v); } catch {}
}

export function useAutoLogout() {
  const navigate = useNavigate();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);

  // All mutable state lives in refs to avoid stale closures across callbacks
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActivityRef = useRef(Date.now());
  const showWarningRef = useRef(false);
  const navigateRef = useRef(navigate);

  // Keep navigateRef fresh without re-triggering effects
  useEffect(() => { navigateRef.current = navigate; }, [navigate]);

  const clearAllTimers = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null; }
  }, []);

  const doLogout = useCallback(() => {
    clearAllTimers();
    showWarningRef.current = false;
    setShowWarning(false);
    localStorage.removeItem("user");
    navigateRef.current("/login");
  }, [clearAllTimers]);

  const startCountdown = useCallback(() => {
    setSecondsLeft(60);
    showWarningRef.current = true;
    setShowWarning(true);

    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null; }
          doLogout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [doLogout]);

  const scheduleLogout = useCallback(() => {
    const setting = getAutoLogoutTimeout();
    if (setting === "never") return;

    clearAllTimers();

    const totalMs = parseInt(setting) * 60 * 1000;
    const warningMs = 60_000; // warn 60 s before logout

    // Store when this timer was scheduled so we can recalculate on visibility change
    const scheduledAt = Date.now();
    const idleDeadline = lastActivityRef.current + totalMs;

    const msUntilWarning = Math.max(0, idleDeadline - warningMs - scheduledAt);

    timerRef.current = setTimeout(() => {
      // Double-check that user hasn't been active in the meantime
      const now = Date.now();
      const msIdleSinceActivity = now - lastActivityRef.current;
      if (msIdleSinceActivity < totalMs - warningMs - 500) {
        // User was active — reschedule from actual last activity
        scheduleLogout();
        return;
      }
      startCountdown();
    }, msUntilWarning);
  }, [clearAllTimers, startCountdown]);

  const stayLoggedIn = useCallback(() => {
    clearAllTimers();
    showWarningRef.current = false;
    setShowWarning(false);
    lastActivityRef.current = Date.now();
    scheduleLogout();
  }, [clearAllTimers, scheduleLogout]);

  // Reset the idle timer on user activity
  const onActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    // Only reschedule if warning is not currently showing (don't reset during countdown)
    if (!showWarningRef.current) {
      scheduleLogout();
    }
  }, [scheduleLogout]);

  useEffect(() => {
    const isLoggedIn = !!localStorage.getItem("user");
    if (!isLoggedIn) return;

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"];
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    // Re-check timers when the tab becomes visible again.
    // Browsers throttle/pause setTimeout when a tab is hidden — this compensates.
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const setting = getAutoLogoutTimeout();
      if (setting === "never") return;

      const totalMs = parseInt(setting) * 60 * 1000;
      const warningMs = 60_000;
      const now = Date.now();
      const elapsed = now - lastActivityRef.current;

      if (showWarningRef.current) {
        // Already in countdown — recompute remaining seconds
        const remaining = Math.max(0, Math.ceil((lastActivityRef.current + totalMs - now) / 1000));
        if (remaining <= 0) {
          doLogout();
        } else {
          setSecondsLeft(remaining);
        }
      } else if (elapsed >= totalMs - warningMs) {
        // Should be in warning phase
        startCountdown();
      } else if (elapsed >= totalMs) {
        // Should have logged out already
        doLogout();
      } else {
        // Reschedule with corrected remaining time
        scheduleLogout();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    // Start the initial timer
    scheduleLogout();

    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisibility);
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);  // Run once on mount — all callbacks are stable refs

  return { showWarning, secondsLeft, stayLoggedIn, doLogout };
}
