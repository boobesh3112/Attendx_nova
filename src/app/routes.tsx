import { createHashRouter, useLocation } from "react-router";
import { lazy, Suspense } from "react";
import { motion, AnimatePresence } from "motion/react";
import { effectiveAnimLevel } from "./utils/animationMode";

// ─── Eager imports (small, always needed) ─────────────────────────────────────
import { Splash }       from "./pages/Splash";
import { SignUp }        from "./pages/SignUp";
import { Login }         from "./pages/Login";
// InitialSetup removed — setup is now integrated into SignUp.tsx multi-step wizard
import { useEffect } from "react";
import { useNavigate as useNavSetup } from "react-router";
function SetupRedirect() {
  const nav = useNavSetup();
  useEffect(() => {
    const done = localStorage.getItem("setupComplete");
    nav(done === "true" ? "/app" : "/signup", { replace: true });
  }, [nav]);
  return null;
}
import { NotFound }      from "./pages/NotFound";
import { RequireAuth }   from "./components/RequireAuth";
import { MainLayout }    from "./layouts/MainLayout";  // eager — tiny, always needed
import { PageSkeleton }  from "./components/PageSkeleton";

// ─── Lazy page chunks ─────────────────────────────────────────────────────────
const Home      = lazy(() => import("./pages/Home").then(m => ({ default: m.Home })));
const Mark      = lazy(() => import("./pages/Mark").then(m => ({ default: m.Mark })));
const Analytics = lazy(() => import("./pages/Analytics").then(m => ({ default: m.Analytics })));
const Students  = lazy(() => import("./pages/Students").then(m => ({ default: m.Students })));
const Profile   = lazy(() => import("./pages/Profile").then(m => ({ default: m.Profile })));
const Timetable = lazy(() => import("./pages/Timetable").then(m => ({ default: m.Timetable })));
const FacultyPage = lazy(() => import("./pages/Faculty").then(m => ({ default: m.FacultyPage })));
const NavigationShowcase = lazy(() => import("./pages/NavigationShowcase").then(m => ({ default: m.NavigationShowcase })));
const AttendanceCalendar = lazy(() => import("./pages/AttendanceCalendar").then(m => ({ default: m.AttendanceCalendar })));
const HolidaysPage = lazy(() => import("./pages/Holidays").then(m => ({ default: m.HolidaysPage })));
const ExportCenter = lazy(() => import("./pages/ExportCenter").then(m => ({ default: m.ExportCenter })));

// ─── Per-page animated wrapper ────────────────────────────────────────────────
/**
 * WHY THIS EXISTS:
 * Previously the Suspense wrapped the entire MainLayout. When React
 * suspended on a lazy child page, it unmounted the whole layout (nav bar
 * included) and showed a full-screen loader — the "blank page" bug.
 *
 * Now each route gets its own <Suspense> + enter animation INSIDE the
 * layout's content div. The nav bar never unmounts. AnimatePresence
 * mode="sync" means exit and enter overlap so there is never a blank gap.
 */
function PageShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const level = effectiveAnimLevel();

  const variants =
    level === "off"
      ? {}
      : level === "balanced"
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1, transition: { duration: 0.22 } },
          exit:    { opacity: 0, transition: { duration: 0.16 } },
        }
      : {
          initial: { opacity: 0, y: 14, filter: "blur(5px)" },
          animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] } },
          exit:    { opacity: 0, y: -10, filter: "blur(4px)", transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } },
        };

  const content = (
    <Suspense fallback={<PageSkeleton />}>
      {children}
    </Suspense>
  );

  if (level === "off") return content;

  return (
    <AnimatePresence mode="sync" initial={false}>
      <motion.div
        key={pathname}
        variants={variants}
        initial="initial"
        animate="animate"
        exit="exit"
        style={{ willChange: "transform, opacity, filter" }}
      >
        {content}
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Router ───────────────────────────────────────────────────────────────────
export const router = createHashRouter([
  // Public — no auth required
  { path: "/",       Component: Splash       },
  { path: "/signup", Component: SignUp       },
  { path: "/login",  Component: Login        },
  // /setup now redirects to /signup — setup is integrated into the wizard
  { path: "/setup",  Component: SetupRedirect },

  // Protected — RequireAuth checks localStorage synchronously and redirects
  {
    Component: RequireAuth,
    children: [
      {
        path: "/app",
        Component: MainLayout,          // eager, never Suspended
        children: [
          { index: true,      element: <PageShell><Home /></PageShell>      },
          { path: "mark",     element: <PageShell><Mark /></PageShell>      },
          { path: "analytics",element: <PageShell><Analytics /></PageShell> },
          { path: "analytics/calendar", element: <PageShell><AttendanceCalendar /></PageShell> },
          { path: "analytics/export", element: <PageShell><ExportCenter /></PageShell> },
          { path: "export", element: <PageShell><ExportCenter /></PageShell> },
          { path: "calendar", element: <PageShell><AttendanceCalendar /></PageShell> },
          { path: "students", element: <PageShell><Students /></PageShell>  },
          { path: "timetable",element: <PageShell><Timetable /></PageShell> },
          { path: "profile",  element: <PageShell><Profile /></PageShell>   },
          { path: "faculty",  element: <PageShell><FacultyPage /></PageShell> },
          { path: "holidays", element: <PageShell><HolidaysPage /></PageShell> },
          { path: "navigation", element: <PageShell><NavigationShowcase /></PageShell> },
        ],
      },
    ],
  },

  { path: "*", Component: NotFound },
]);
