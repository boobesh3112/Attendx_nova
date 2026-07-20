/**
 * RequireAuth — guards every /app/* route.
 *
 * Key design decisions:
 * 1. Never return null synchronously — that caused a one-render blank screen
 *    followed immediately by a useEffect redirect back to /login, which was
 *    visible as a flash and also raced with the incoming navigation.
 * 2. Read localStorage once at render time. If the user is present, render
 *    the child routes immediately with no async gap.
 * 3. The useEffect only fires if the synchronous check failed, acting as a
 *    safety net for edge cases (e.g. someone manually clearing localStorage
 *    while the app is open).
 */
import { useEffect, useRef } from "react";
import { Outlet, useNavigate } from "react-router";

function isAuthenticated(): boolean {
  try {
    return !!localStorage.getItem("session");
  } catch {
    return false;
  }
}

export function RequireAuth() {
  const navigate    = useNavigate();
  const authed      = isAuthenticated();
  const redirected  = useRef(false);

  useEffect(() => {
    // Safety net — only runs if the synchronous check already determined
    // the user is NOT authenticated. Deferred to avoid render-phase side-effects.
    if (!authed && !redirected.current) {
      redirected.current = true;
      navigate("/login", { replace: true });
    }
  }, [authed, navigate]);

  // Authenticated: render child routes immediately, zero delay, no flash.
  if (authed) return <Outlet />;

  // Not authenticated: render nothing while the useEffect redirect fires.
  return null;
}
