import { Outlet, useNavigate, useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  Home,
  CheckSquare,
  Users,
  User,
  Calendar,
  GraduationCap,
  BarChart3,
  Search,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  Activity,
  Share2,
  Shield,
  Settings,
  HelpCircle,
  MessageSquare,
  LogOut,
  Command,
  Bell,
  Sparkles,
  Layers,
  Zap,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { themeSystem, type ThemeMode } from "../utils/themeSystem";
import { AIChatbot } from "../components/AIChatbot";
import { AutoLogoutWarning } from "../components/AutoLogoutWarning";
import { useState, useRef, useEffect, useCallback } from "react";
import { useScreenSize, getNavConfig } from "../hooks/useScreenSize";
import { shakeDetector, loadShakeSettings } from "../utils/shakeGestures";
import { triggerRipple } from "../utils/ripple";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { useAutoLogout } from "../hooks/useAutoLogout";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { ScrollProgress } from "../components/ScrollProgress";
import { ExitConfirmation } from "../components/ExitConfirmation";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { format } from "date-fns";
import { storage } from "../utils/storage";

// Tooltip contextual preview data for collapsed desktop sidebar
const DESKTOP_TOOLTIPS: Record<string, { title: string; subtitle: string; bullets: string[] }> = {
  Home: {
    title: "Dashboard Overview",
    subtitle: "Real-time class stats & timetable",
    bullets: ["Live Period Tracker", "Today's Attendance", "Quick Actions"],
  },
  "Mark Attendance": {
    title: "Mark Attendance",
    subtitle: "Quick hourly verification",
    bullets: ["2 Pending Hours", "Batch Selection", "Face / Passcode Auth"],
  },
  Timetable: {
    title: "Weekly Timetable",
    subtitle: "Schedule & room allocations",
    bullets: ["5 Classes Today", "Room 304 - CSE Dept", "Faculty Assignments"],
  },
  Analytics: {
    title: "Attendance Analytics",
    subtitle: "In-depth attendance trends & reports",
    bullets: ["Attendance Trends Over Time", "Subject Breakdown", "Export PDF / Excel"],
  },
  Students: {
    title: "Student Roster",
    subtitle: "Class list & individual records",
    bullets: ["64 Enrolled Students", "Defaulter Warnings", "Parent Contacts"],
  },
  Faculty: {
    title: "Faculty Directory",
    subtitle: "Subject staff contacts & hours",
    bullets: ["12 Department Staff", "Email & Extension", "Consultation Times"],
  },
  Activity: {
    title: "Recent Activity Log",
    subtitle: "Audit trail of changes",
    bullets: ["Marking History", "Sync Logs", "Admin Modifications"],
  },
  Shared: {
    title: "Shared Reports",
    subtitle: "Class Representative shares",
    bullets: ["Departmental Exports", "Parent Portals", "CSV Downloads"],
  },
  Privacy: {
    title: "Privacy & Security",
    subtitle: "Biometrics & permissions",
    bullets: ["WebAuthn Status", "Passcode Lock", "Session Encryption"],
  },
  Settings: {
    title: "App Settings",
    subtitle: "System preferences & theme",
    bullets: ["Theme Switcher", "Notification Rules", "Backup & Restore"],
  },
  Help: {
    title: "Help & Guidance",
    subtitle: "User guides & FAQs",
    bullets: ["CR User Manual", "System Status", "Support Desk"],
  },
  Chat: {
    title: "AI Companion Chat",
    subtitle: "Smart assistant for CRs",
    bullets: ["5 Unread Suggestions", "Attendance Predictor", "Query Resolver"],
  },
  Navigation: {
    title: "Navigation Architecture",
    subtitle: "4-Frame Specification Showcase",
    bullets: ["Mobile vs Desktop Rail", "Design Token Specs", "Hover Micro-interactions"],
  },
};

// Gaussian falloff calculation for smooth magnification
function calculateMagnification(distance: number, maxDistance: number = 150): number {
  if (distance > maxDistance) return 1;

  // Gaussian curve for smooth falloff
  const normalizedDistance = distance / maxDistance;
  const magnification = 1 + (0.6 * Math.exp(-3 * normalizedDistance * normalizedDistance));

  return magnification;
}

// Calculate vertical float based on magnification
function calculateFloat(magnification: number): number {
  return (magnification - 1) * -20; // Negative = upward movement
}

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [mouseX, setMouseX] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { showWarning, secondsLeft, stayLoggedIn, doLogout } = useAutoLogout();
  const scrollRef   = useRef<HTMLDivElement>(null);
  const { width }   = useScreenSize();
  const navConfig   = getNavConfig(width);

  // Desktop sidebar state
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [sidebarHoveredItem, setSidebarHoveredItem] = useState<string | null>(null);
  const [sidebarSearchText, setSidebarSearchText] = useState("");

  // App Context & Theme System integration
  let userContext: any = null;
  let setupDataContext: any = null;
  try {
    const appData = useApp();
    userContext = appData?.user;
    setupDataContext = appData?.setupData;
  } catch {
    // Graceful fallback if rendered outside provider
  }

  const [currentTheme, setCurrentTheme] = useState<ThemeMode>(() => themeSystem.getTheme());
  const [dynamicUser, setDynamicUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
  });

  useEffect(() => {
    const unsubscribe = themeSystem.subscribe((theme) => {
      setCurrentTheme(theme);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const syncUser = () => {
      try { setDynamicUser(JSON.parse(localStorage.getItem("user") || "{}")); } catch {}
    };
    window.addEventListener("attendx-user-updated", syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener("attendx-user-updated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const rawEmail = userContext?.email || dynamicUser?.email || "";
  const nameFromEmail = rawEmail ? (rawEmail.split("@")[0].charAt(0).toUpperCase() + rawEmail.split("@")[0].slice(1)) : "";
  const userName = userContext?.name || dynamicUser?.name || setupDataContext?.name || nameFromEmail || "Class Representative";
  const userRole = userContext?.role || setupDataContext?.role || "Class Representative";
  const userPhoto = userContext?.profilePhoto || dynamicUser?.profilePhoto;
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "CR";

  // Check unread notifications status dynamically for the sidebar bell dot
  const [hasUnreadNotifs, setHasUnreadNotifs] = useState(false);

  useEffect(() => {
    const checkNotifs = () => {
      try {
        const todayKey = format(new Date(), "yyyy-MM-dd");
        const todayData = storage.getAttendance(todayKey);
        const records = Array.isArray(todayData?.records) ? todayData.records : [];
        const isMarked = records.length > 0;
        const students = storage.getStudents() || [];
        const allAttendance = storage.getAttendance() || {};
        const lowStudents = students.filter((s: any) => {
          let p = 0, t = 0;
          Object.values(allAttendance).forEach((d: any) => {
            if (d?.records) {
              const r = d.records.find((rec: any) => rec.studentId === s.id);
              if (r) { t++; if (r.status === "present" || r.status === "onduty") p++; }
            }
          });
          return t >= 3 && (p / t) < 0.75;
        });
        const lastBackup = storage.getSetting("lastBackupDate") || localStorage.getItem("lastBackupDate");
        const notifIds = [
          isMarked ? `att-today-${todayKey}` : `att-pending-${todayKey}`,
          ...(lowStudents.length > 0 ? [`low-att-${lowStudents.length}`] : []),
          ...(!lastBackup ? ["backup-needed"] : []),
        ];
        const dismissed = JSON.parse(localStorage.getItem("dismissedNotifications") || "[]");
        setHasUnreadNotifs(notifIds.some(id => !dismissed.includes(id)));
      } catch {
        setHasUnreadNotifs(false);
      }
    };

    checkNotifs();
    window.addEventListener("storage", checkNotifs);
    window.addEventListener("attendx-user-updated", checkNotifs);
    const interval = setInterval(checkNotifs, 8000);
    return () => {
      window.removeEventListener("storage", checkNotifs);
      window.removeEventListener("attendx-user-updated", checkNotifs);
      clearInterval(interval);
    };
  }, []);

  // Keyboard shortcut for Ctrl+D search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "d" || e.key === "D")) {
        e.preventDefault();
        setIsSidebarExpanded(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navItems = [
    { path: "/app",            icon: Home,          label: "Home",      key: "h" },
    { path: "/app/mark",       icon: CheckSquare,   label: "Mark",      key: "m" },
    { path: "/app/timetable",  icon: Calendar,      label: "Timetable", key: "t" },
    { path: "/app/students",   icon: Users,         label: "Students",  key: "s" },
    { path: "/app/faculty",    icon: GraduationCap, label: "Faculty",   key: "f" },
    { path: "/app/profile",    icon: User,          label: "Profile",   key: "p" },
  ];

  // Shake gesture handler
  const handleShake = useCallback(() => {
    const s = loadShakeSettings();
    if (!s.enabled || s.action === "none") return;
    if (s.action === "navigate_home" || s.action === "refresh_dashboard") navigate("/app");
    else if (s.action === "navigate_mark" || s.action === "mark_attendance" || s.action === "quick_attendance") navigate("/app/mark");
    else if (s.action === "navigate_students") navigate("/app/students");
    else if (s.action === "navigate_faculty") navigate("/app/faculty");
    else if (s.action === "open_timetable") navigate("/app/timetable");
    else if (s.action === "navigate_profile") navigate("/app/profile");
    else if (s.action === "toggle_theme") window.dispatchEvent(new CustomEvent("attendx-toggle-theme"));
    else if (s.action === "open_ai_assistant") window.dispatchEvent(new CustomEvent("attendx-open-chatbot"));
    else if (s.action === "open_notifications") window.dispatchEvent(new CustomEvent("attendx-open-notifications"));
  }, [navigate]);

  useEffect(() => {
    shakeDetector.start(handleShake);
    return () => shakeDetector.stop();
  }, [handleShake]);

  // Keyboard shortcuts — navigate between pages
  useKeyboardShortcuts(
    navItems.map((item) => ({
      key: item.key,
      description: `Go to ${item.label}`,
      action: () => { navigate(item.path); sounds.playPageTransition(); haptics.light(); },
    }))
  );

  const isActive = (path: string) => {
    if (path === "/app") {
      return location.pathname === "/app";
    }
    return location.pathname.startsWith(path);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!navRef.current) return;
    const rect = navRef.current.getBoundingClientRect();
    setMouseX(e.clientX - rect.left);
  };

  const handleMouseLeave = () => {
    setMouseX(null);
    setHoveredIndex(null);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!navRef.current || e.touches.length === 0) return;
    const rect = navRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    setMouseX(touch.clientX - rect.left);
  };

  const handleTouchEnd = () => {
    setMouseX(null);
    setHoveredIndex(null);
  };

  const getIconTransform = (index: number) => {
    if (mouseX === null || !itemRefs.current[index]) {
      return { scale: 1, y: 0 };
    }

    const itemRect = itemRefs.current[index]!.getBoundingClientRect();
    const navRect = navRef.current!.getBoundingClientRect();
    const itemCenter = itemRect.left - navRect.left + itemRect.width / 2;
    const distance = Math.abs(mouseX - itemCenter);

    const magnification = calculateMagnification(distance);
    const float = calculateFloat(magnification);

    return { scale: magnification, y: float };
  };

  const isDesktop = width >= 1024;

  return (
    <div className="min-h-screen gradient-bg flex flex-col lg:flex-row">
      {/* ========================================================================= */}
      {/* DESKTOP SIDEBAR (≥1024px) - Collapsible (80px) & Expanded (280px)         */}
      {/* ========================================================================= */}
      <aside
        className={`hidden lg:flex flex-col justify-between fixed top-0 left-0 bottom-0 z-40 bg-gradient-to-b from-[#13111C] via-[#1a103c] to-[#251249] border-r border-white/10 backdrop-blur-xl transition-all duration-300 shadow-2xl ${
          isSidebarExpanded ? "w-[288px] p-4" : "w-[92px] p-3 items-center"
        }`}
      >
        {/* TOP SECTION: LOGO + SEARCH + SECTIONS */}
        <div className="w-full space-y-4">
          {/* Logo & Expand Toggle Bar */}
          {isSidebarExpanded ? (
            <div className="flex items-center justify-between w-full">
              <div
                onClick={() => {
                  navigate("/app");
                  sounds.playPageTransition();
                }}
                className="flex items-center gap-2.5 cursor-pointer group min-w-0"
              >
                <div className="w-[42px] h-[42px] rounded-[10px] bg-white/10 border border-white/20 flex items-center justify-center shrink-0 shadow-md group-hover:border-emerald-300/50 transition-all overflow-hidden p-1">
                  <img src="/attendx-nova-logo.svg" alt="AttendX Nova" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-white text-sm leading-tight truncate">
                    AttendX Nova
                  </h2>
                  <span className="text-[10px] text-emerald-400 font-mono font-medium block">
                    Pro CR Suite
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsSidebarExpanded(false);
                  sounds.playHover();
                  haptics.light();
                }}
                className="p-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 hover:text-emerald-200 transition-all shrink-0 border border-emerald-500/30 shadow-sm"
                title="Collapse Sidebar"
              >
                <ChevronLeft size={18} />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-1">
              <div
                onClick={() => {
                  navigate("/app");
                  sounds.playPageTransition();
                }}
                className="w-[40px] h-[40px] rounded-[10px] bg-white/10 border border-white/20 flex items-center justify-center shrink-0 shadow-md cursor-pointer hover:border-emerald-300/50 transition-all overflow-hidden p-1"
                title="AttendX Nova"
              >
                <img src="/attendx-nova-logo.svg" alt="AttendX Nova" className="w-full h-full object-contain" />
              </div>

              <button
                onClick={() => {
                  setIsSidebarExpanded(true);
                  sounds.playHover();
                  haptics.light();
                }}
                className="w-8 h-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 hover:text-white transition-all shrink-0 border border-emerald-500/40 flex items-center justify-center shadow-md shadow-emerald-950/40 hover:scale-105 active:scale-95"
                title="Expand Sidebar"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}

          {/* Search Control */}
          {isSidebarExpanded ? (
            <div className="relative flex items-center w-full">
              <Search size={15} className="absolute left-3 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search..."
                value={sidebarSearchText}
                onChange={(e) => setSidebarSearchText(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-14 py-2 text-xs text-white placeholder-slate-400/70 focus:outline-none focus:border-indigo-500 transition-all"
              />
              <div className="absolute right-2 px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono text-slate-300 border border-white/10 flex items-center gap-0.5">
                <Command size={9} /> D
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                setIsSidebarExpanded(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
              onMouseEnter={() => setSidebarHoveredItem("Search")}
              onMouseLeave={() => setSidebarHoveredItem(null)}
              className="w-11 h-11 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-white/5"
              title="Search (Ctrl+D)"
            >
              <Search size={18} />
            </button>
          )}

          <div className="w-full h-[1px] bg-white/10 my-1" />

          {/* GROUPED NAVIGATION SECTIONS */}
          <div className="w-full space-y-4 overflow-y-auto max-h-[calc(100vh-280px)] pr-0.5">
            {/* SECTION 1: GENERAL */}
            <div className="space-y-1">
              {isSidebarExpanded && (
                <span className="text-[10px] font-semibold tracking-wider text-indigo-300/60 uppercase px-3 mb-1 block">
                  General
                </span>
              )}

              {/* Home */}
              <button
                onClick={() => {
                  navigate("/app");
                  sounds.playPageTransition();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Home")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all duration-200 relative ${
                  isSidebarExpanded
                    ? `px-3 py-2.5 rounded-xl justify-between ${
                        isActive("/app") && location.pathname === "/app"
                          ? "text-white font-medium shadow-lg shadow-purple-950/40"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`
                    : `w-11 h-11 mx-auto rounded-xl justify-center ${
                        isActive("/app") && location.pathname === "/app"
                          ? "text-white shadow-lg shadow-purple-950/40"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      }`
                }`}
              >
                {isActive("/app") && location.pathname === "/app" && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl border border-purple-400/30 z-0 shadow-md shadow-purple-950/50"
                    transition={{ type: "spring", stiffness: 380, damping: 28, mass: 0.7 }}
                  />
                )}
                <div className="flex items-center gap-2.5 text-xs relative z-10">
                  <Home size={18} className={isActive("/app") && location.pathname === "/app" ? "text-emerald-300" : ""} />
                  {isSidebarExpanded && <span>Home</span>}
                </div>
                {isActive("/app") && location.pathname === "/app" && (
                  <motion.span
                    layoutId="sidebarActiveDot"
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] relative z-10"
                    transition={{ type: "spring", stiffness: 450, damping: 28 }}
                  />
                )}
              </button>

              {/* Mark Attendance */}
              <button
                onClick={() => {
                  navigate("/app/mark");
                  sounds.playPageTransition();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Mark Attendance")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all duration-200 relative ${
                  isSidebarExpanded
                    ? `px-3 py-2.5 rounded-xl justify-between ${
                        isActive("/app/mark")
                          ? "text-white font-medium shadow-lg shadow-purple-950/40"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`
                    : `w-11 h-11 mx-auto rounded-xl justify-center ${
                        isActive("/app/mark")
                          ? "text-white shadow-lg shadow-purple-950/40"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      }`
                }`}
              >
                {isActive("/app/mark") && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl border border-purple-400/30 z-0 shadow-md shadow-purple-950/50"
                    transition={{ type: "spring", stiffness: 380, damping: 28, mass: 0.7 }}
                  />
                )}
                <div className="flex items-center gap-2.5 text-xs relative z-10">
                  <CheckSquare size={18} className={isActive("/app/mark") ? "text-emerald-300" : ""} />
                  {isSidebarExpanded && <span>Mark Attendance</span>}
                </div>
                {isActive("/app/mark") && (
                  <motion.span
                    layoutId="sidebarActiveDot"
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] relative z-10"
                    transition={{ type: "spring", stiffness: 450, damping: 28 }}
                  />
                )}
              </button>

              {/* Timetable */}
              <button
                onClick={() => {
                  navigate("/app/timetable");
                  sounds.playPageTransition();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Timetable")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all duration-200 relative ${
                  isSidebarExpanded
                    ? `px-3 py-2.5 rounded-xl justify-between ${
                        isActive("/app/timetable")
                          ? "text-white font-medium shadow-lg shadow-purple-950/40"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`
                    : `w-11 h-11 mx-auto rounded-xl justify-center ${
                        isActive("/app/timetable")
                          ? "text-white shadow-lg shadow-purple-950/40"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      }`
                }`}
              >
                {isActive("/app/timetable") && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl border border-purple-400/30 z-0 shadow-md shadow-purple-950/50"
                    transition={{ type: "spring", stiffness: 380, damping: 28, mass: 0.7 }}
                  />
                )}
                <div className="flex items-center gap-2.5 text-xs relative z-10">
                  <Calendar size={18} className={isActive("/app/timetable") ? "text-emerald-300" : ""} />
                  {isSidebarExpanded && <span>Timetable</span>}
                </div>
                {isActive("/app/timetable") && (
                  <motion.span
                    layoutId="sidebarActiveDot"
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] relative z-10"
                    transition={{ type: "spring", stiffness: 450, damping: 28 }}
                  />
                )}
              </button>

              {/* Analytics */}
              <button
                onClick={() => {
                  navigate("/app/analytics");
                  sounds.playPageTransition();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Analytics")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all duration-200 relative ${
                  isSidebarExpanded
                    ? `px-3 py-2.5 rounded-xl justify-between ${
                        isActive("/app/analytics")
                          ? "text-white font-medium shadow-lg shadow-purple-950/40"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`
                    : `w-11 h-11 mx-auto rounded-xl justify-center ${
                        isActive("/app/analytics")
                          ? "text-white shadow-lg shadow-purple-950/40"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      }`
                }`}
              >
                {isActive("/app/analytics") && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl border border-purple-400/30 z-0 shadow-md shadow-purple-950/50"
                    transition={{ type: "spring", stiffness: 380, damping: 28, mass: 0.7 }}
                  />
                )}
                <div className="flex items-center gap-2.5 text-xs relative z-10">
                  <BarChart3 size={18} className={isActive("/app/analytics") ? "text-emerald-300" : ""} />
                  {isSidebarExpanded && (
                    <span className="flex items-center gap-1.5">
                      Analytics
                      <span className="px-1 py-0.2 bg-indigo-500/30 text-indigo-200 text-[9px] rounded font-mono">
                        NEW
                      </span>
                    </span>
                  )}
                </div>
              </button>

              {/* Students */}
              <button
                onClick={() => {
                  navigate("/app/students");
                  sounds.playPageTransition();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Students")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all duration-200 relative ${
                  isSidebarExpanded
                    ? `px-3 py-2.5 rounded-xl justify-between ${
                        isActive("/app/students")
                          ? "text-white font-medium shadow-lg shadow-purple-950/40"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`
                    : `w-11 h-11 mx-auto rounded-xl justify-center ${
                        isActive("/app/students")
                          ? "text-white shadow-lg shadow-purple-950/40"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      }`
                }`}
              >
                {isActive("/app/students") && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl border border-purple-400/30 z-0 shadow-md shadow-purple-950/50"
                    transition={{ type: "spring", stiffness: 380, damping: 28, mass: 0.7 }}
                  />
                )}
                <div className="flex items-center gap-2.5 text-xs relative z-10">
                  <Users size={18} className={isActive("/app/students") ? "text-emerald-300" : ""} />
                  {isSidebarExpanded && <span>Students</span>}
                </div>
              </button>

              {/* Faculty */}
              <button
                onClick={() => {
                  navigate("/app/faculty");
                  sounds.playPageTransition();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Faculty")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all duration-200 relative ${
                  isSidebarExpanded
                    ? `px-3 py-2.5 rounded-xl justify-between ${
                        isActive("/app/faculty")
                          ? "text-white font-medium shadow-lg shadow-purple-950/40"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`
                    : `w-11 h-11 mx-auto rounded-xl justify-center ${
                        isActive("/app/faculty")
                          ? "text-white shadow-lg shadow-purple-950/40"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      }`
                }`}
              >
                {isActive("/app/faculty") && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl border border-purple-400/30 z-0 shadow-md shadow-purple-950/50"
                    transition={{ type: "spring", stiffness: 380, damping: 28, mass: 0.7 }}
                  />
                )}
                <div className="flex items-center gap-2.5 text-xs relative z-10">
                  <GraduationCap size={18} className={isActive("/app/faculty") ? "text-emerald-300" : ""} />
                  {isSidebarExpanded && <span>Faculty</span>}
                </div>
              </button>
            </div>

            <div className="w-full h-[1px] bg-white/10 my-1" />

            {/* SECTION 2: SUPPORT */}
            <div className="space-y-1">
              {isSidebarExpanded && (
                <span className="text-[10px] font-semibold tracking-wider text-indigo-300/60 uppercase px-3 mb-1 block">
                  Support
                </span>
              )}

              <button
                onClick={() => {
                  navigate("/app/profile");
                  sounds.playClick();
                  haptics.light();
                }}
                onMouseEnter={() => setSidebarHoveredItem("Settings")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center ${
                  isSidebarExpanded
                    ? "px-3 py-2 rounded-xl gap-2.5 text-xs text-slate-300 hover:text-white hover:bg-white/5"
                    : "w-11 h-11 mx-auto rounded-xl justify-center text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Settings size={18} />
                {isSidebarExpanded && <span>Settings</span>}
              </button>

              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("attendx-open-chatbot"));
                  sounds.playClick();
                  haptics.light();
                }}
                onMouseEnter={() => setSidebarHoveredItem("AI Chatbox")}
                onMouseLeave={() => setSidebarHoveredItem(null)}
                className={`w-full flex items-center transition-all ${
                  isSidebarExpanded
                    ? "px-3 py-2.5 rounded-xl justify-between text-xs bg-gradient-to-r from-purple-600/30 to-pink-600/30 text-purple-200 border border-purple-500/40 hover:from-purple-600/40 hover:to-pink-600/40 shadow-sm"
                    : "w-11 h-11 mx-auto rounded-xl justify-center bg-purple-600/30 text-purple-200 border border-purple-500/40 hover:bg-purple-600/40 relative shadow-sm"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles size={18} className="text-purple-300 animate-pulse shrink-0" />
                  {isSidebarExpanded && <span className="font-medium truncate">AI Chatbox</span>}
                </div>
                {isSidebarExpanded ? (
                  <span className="px-1.5 py-0.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-[9px] rounded-full shadow-sm">
                    NOVA
                  </span>
                ) : (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-pink-500 ring-2 ring-indigo-950 animate-ping" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM FOOTER: Theme Switch & Profile */}
        <div className="w-full pt-3 border-t border-white/10 space-y-3">
          {isSidebarExpanded ? (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/5">
              <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                {currentTheme === "light" && <Sun size={14} className="text-amber-300" />}
                {currentTheme === "dark" && <Moon size={14} className="text-indigo-300" />}
                {currentTheme === "amoled" && <Zap size={14} className="text-emerald-300" />}
                <span className="capitalize">{currentTheme}</span>
              </div>
              <div className="flex items-center bg-black/40 p-0.5 rounded-lg border border-white/10 text-[9px] font-mono">
                <button
                  onClick={() => {
                    themeSystem.setTheme("light");
                    sounds.playClick();
                    haptics.light();
                  }}
                  className={`px-1.5 py-0.5 rounded transition-all ${
                    currentTheme === "light"
                      ? "bg-amber-500/30 text-amber-300 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Light
                </button>
                <button
                  onClick={() => {
                    themeSystem.setTheme("dark");
                    sounds.playClick();
                    haptics.light();
                  }}
                  className={`px-1.5 py-0.5 rounded transition-all ${
                    currentTheme === "dark"
                      ? "bg-indigo-600 text-white font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Dark
                </button>
                <button
                  onClick={() => {
                    themeSystem.setTheme("amoled");
                    sounds.playClick();
                    haptics.light();
                  }}
                  className={`px-1.5 py-0.5 rounded transition-all ${
                    currentTheme === "amoled"
                      ? "bg-emerald-500/30 text-emerald-300 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  AMOLED
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                themeSystem.toggleLightDark();
                sounds.playClick();
                haptics.light();
              }}
              className="w-10 h-10 mx-auto rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-white/5"
              title={`Theme: ${currentTheme.toUpperCase()} (Click to toggle)`}
            >
              {currentTheme === "light" && <Sun size={15} className="text-amber-300" />}
              {currentTheme === "dark" && <Moon size={15} className="text-indigo-300" />}
              {currentTheme === "amoled" && <Zap size={15} className="text-emerald-300" />}
            </button>
          )}

          {/* User Profile */}
          {isSidebarExpanded ? (
            <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all border border-white/5">
              <div
                onClick={() => navigate("/app/profile")}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer"
              >
                <div className="relative shrink-0">
                  {userPhoto ? (
                    <img
                      src={userPhoto}
                      alt={userName}
                      className="w-9 h-9 rounded-full object-cover ring-2 ring-emerald-400/80"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-emerald-500 to-indigo-600 p-0.5">
                      <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-xs font-bold text-white">
                        {userInitials}
                      </div>
                    </div>
                  )}
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate leading-snug">
                    {userName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {userRole}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 text-slate-400">
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent("attendx-open-notifications"))}
                  className="p-1 hover:text-white rounded-lg hover:bg-white/10 relative"
                  title="Notifications"
                >
                  <Bell size={14} />
                  {hasUnreadNotifs && (
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  )}
                </button>
                <button
                  onClick={doLogout}
                  className="p-1 hover:text-rose-400 rounded-lg hover:bg-white/10"
                  title="Logout"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => navigate("/app/profile")}
              className="relative cursor-pointer mx-auto"
              title={`${userName} (${userRole})`}
            >
              {userPhoto ? (
                <img
                  src={userPhoto}
                  alt={userName}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-400/80 shadow-md"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-indigo-600 p-0.5 shadow-md">
                  <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-xs font-bold text-white">
                    {userInitials}
                  </div>
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#13111C]" />
            </div>
          )}
        </div>

        {/* HOVER TOOLTIP POPOVER ON COLLAPSED SIDEBAR */}
        <AnimatePresence>
          {!isSidebarExpanded && sidebarHoveredItem && DESKTOP_TOOLTIPS[sidebarHoveredItem] && (
            <motion.div
              initial={{ opacity: 0, x: 10, scale: 0.95 }}
              animate={{ opacity: 1, x: 20, scale: 1 }}
              exit={{ opacity: 0, x: 10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute left-full top-12 z-50 w-64 p-4 rounded-xl bg-[#181236] border border-indigo-400/30 shadow-2xl shadow-indigo-950/90 text-white pointer-events-none backdrop-blur-xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
                <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">
                  {DESKTOP_TOOLTIPS[sidebarHoveredItem].title}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <p className="text-[11px] text-indigo-200/80 mb-2 italic">
                {DESKTOP_TOOLTIPS[sidebarHoveredItem].subtitle}
              </p>
              <ul className="space-y-1 text-[11px] text-slate-300">
                {DESKTOP_TOOLTIPS[sidebarHoveredItem].bullets.map((b, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-emerald-400 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="absolute top-6 -left-1.5 w-3 h-3 bg-[#181236] border-l border-b border-indigo-400/30 rotate-45" />
            </motion.div>
          )}
        </AnimatePresence>
      </aside>

      {/* Main content wrapper with margin shift on desktop when sidebar is present */}
      <div
        ref={scrollRef}
        className={`flex-1 overflow-y-auto pb-28 transition-all duration-300 ${
          isDesktop ? (isSidebarExpanded ? "lg:pl-[288px]" : "lg:pl-[92px]") : ""
        }`}
      >
        <Outlet />
      </div>

      {/* AI Chatbot (global floating) */}
      <AIChatbot hideFab={isDesktop || isSidebarExpanded} />

      {/* Scroll progress indicator */}
      <ScrollProgress container={scrollRef as React.RefObject<HTMLElement>} />

      {/* Custom exit confirmation (intercepts back button + beforeunload) */}
      <ExitConfirmation />

      {/* Auto logout warning */}
      <AutoLogoutWarning
        show={showWarning}
        secondsLeft={secondsLeft}
        onStay={stayLoggedIn}
        onLogout={doLogout}
      />

      {/* Bottom Navigation Dock with Magnification (Visible on Mobile <1024px) */}
      <motion.nav
        ref={navRef}
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="fixed bottom-0 left-0 right-0 glass-strong border-t border-white/10 z-50 transition-all duration-300 lg:hidden"
        style={{ willChange: "transform" }}
      >
        <div className="flex items-stretch relative" style={{ maxWidth: "100%" }}>
          {/* Active indicator background with spring morphing animation */}
          {navItems.map((item, i) => {
            const active = isActive(item.path);
            if (!active) return null;

            return (
              <motion.div
                key={`indicator-${item.path}`}
                layoutId="activeIndicator"
                className="absolute rounded-2xl bg-gradient-to-r from-purple-600/35 via-indigo-600/40 to-pink-600/35 border border-purple-400/40 shadow-xl shadow-purple-500/25 backdrop-blur-md overflow-hidden"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 28,
                  mass: 0.6,
                }}
                style={{
                  width: itemRefs.current[i]?.offsetWidth || 0,
                  height: itemRefs.current[i]?.offsetHeight || 0,
                  left: itemRefs.current[i]?.offsetLeft || 0,
                  top: itemRefs.current[i]?.offsetTop || 0,
                  zIndex: 0,
                }}
              >
                {/* Morphing ambient glowing inner orb */}
                <motion.div
                  layoutId="morphGlowOrb"
                  className="absolute -inset-2 bg-gradient-to-r from-purple-500/30 via-emerald-400/20 to-pink-500/30 blur-md rounded-2xl"
                  transition={{
                    type: "spring",
                    stiffness: 320,
                    damping: 26,
                  }}
                />
                {/* Top morphing liquid accent bar */}
                <motion.div
                  layoutId="morphTopBar"
                  className="absolute top-0 left-2 right-2 h-[2px] bg-gradient-to-r from-purple-300 via-emerald-300 to-pink-300 rounded-full shadow-[0_0_8px_#a855f7]"
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 28,
                  }}
                />
              </motion.div>
            );
          })}

          {navItems.map((item, index) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            const transform = getIconTransform(index);

            return (
              <motion.button
                key={item.path}
                ref={(el) => (itemRefs.current[index] = el)}
                onClick={(e) => {
                  if (itemRefs.current[index]) triggerRipple(e, itemRefs.current[index]!, { color: "rgba(167,139,250,0.3)", glow: true });
                  if (!isActive(item.path)) {
                    sounds.playPageTransition();
                    haptics.light();
                  }
                  navigate(item.path);
                }}
                onMouseEnter={() => { setHoveredIndex(index); sounds.playHover(); }}
                onMouseLeave={() => setHoveredIndex(null)}
                whileTap={{ scale: 0.9 }}
                className={`relative flex-1 min-w-0 flex flex-col items-center justify-center rounded-xl transition-all duration-300 ${navConfig.itemClass} ${
                  active ? "text-white" : "text-white/50"
                }`}
                style={{ zIndex: 1, willChange: "transform" }}
              >
                {/* Icon with dock magnification */}
                <motion.div
                  animate={{
                    scale: transform.scale,
                    y: transform.y,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                    mass: 0.5,
                  }}
                  className="p-1 rounded-xl"
                  style={{ willChange: "transform" }}
                >
                  <AnimatedIcon
                    icon={Icon}
                    size={navConfig.iconSize}
                    anim={active ? "pulse" : "float"}
                    active={active}
                    delay={index * 0.15}
                  />
                </motion.div>

                {/* Label with synchronized float */}
                <motion.span
                  animate={{
                    y: transform.y * 0.3, // Subtle label movement
                    opacity: transform.scale > 1.2 ? 0.7 : 1,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                  }}
                  className={`${navConfig.labelClass} font-medium truncate w-full text-center leading-none transition-all duration-300`}
                  style={{ willChange: "transform, opacity" }}
                >
                  {item.label}
                </motion.span>

                {/* Tooltip on hover — rendered outside overflow constraint */}
                <AnimatePresence>
                  {hoveredIndex === index && !active && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-black/85 backdrop-blur-sm text-white text-xs rounded-lg whitespace-nowrap pointer-events-none shadow-lg"
                      style={{ willChange: "transform, opacity", zIndex: 60 }}
                    >
                      {item.label}
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-black/85 rotate-45" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}

