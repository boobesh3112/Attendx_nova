import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Home,
  CheckSquare,
  Calendar,
  BarChart3,
  Users,
  GraduationCap,
  User,
  Share2,
  Moon,
  Sun,
  Laptop,
  Search,
  ChevronLeft,
  ChevronRight,
  Bell,
  LogOut,
  Command,
  Sparkles,
  Clock,
  Info,
  Layers,
  MousePointer,
  Check,
  MessageSquare,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

// Tooltip preview data mapping for Frame 4 & hover states
const TOOLTIP_DATA: Record<
  string,
  { title: string; subtitle: string; bullets: string[] }
> = {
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
    bullets: [
      "Attendance Trends Over Time",
      "Subject Breakdown",
      "Export PDF / Excel Reports",
    ],
  },
  Students: {
    title: "Student Roster",
    subtitle: "Class list & individual records",
    bullets: ["64 Enrolled Students", "Defaulter Warnings", "Parent Contact Info"],
  },
  Faculty: {
    title: "Faculty Directory",
    subtitle: "Subject staff contacts & office hours",
    bullets: ["12 Department Staff", "Email & Extension", "Consultation Times"],
  },
  Shared: {
    title: "Shared Reports",
    subtitle: "Class Representative shares",
    bullets: ["Departmental Exports", "Parent Portals", "CSV Downloads"],
  },
  Chat: {
    title: "AI Companion Chat",
    subtitle: "Smart assistant for CRs",
    bullets: ["5 Unread Suggestions", "Attendance Predictor", "Query Resolver"],
  },
};

export function NavigationShowcase() {
  const [activeTab, setActiveTab] = useState("Home");
  const [hoveredItem, setHoveredItem] = useState<string>("Analytics");
  const [searchQuery, setSearchQuery] = useState("");
  const [themeMode, setThemeMode] = useState<"light" | "dark" | "system">("dark");
  const [showDesignSpecs, setShowDesignSpecs] = useState(false);
  const [fabMobileState, setFabMobileState] = useState(true);

  // Time format for mobile frame
  const [clockTime, setClockTime] = useState("9:40 AM");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes();
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      const strTime = `${hours}:${minutes < 10 ? "0" : ""}${minutes} ${ampm}`;
      setClockTime(strTime);
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  const currentUser = (() => {
    try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
  })();
  const userEmailName = currentUser.email ? (currentUser.email.split("@")[0].charAt(0).toUpperCase() + currentUser.email.split("@")[0].slice(1)) : "";
  const showcaseName = currentUser.name || userEmailName || "Class Representative";
  const showcaseInitials = showcaseName.split(" ").filter(Boolean).map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() || "CR";

  const handleItemClick = (label: string) => {
    setActiveTab(label);
    sounds.playPageTransition();
    haptics.light();
  };

  return (
    <div className="min-h-screen bg-[#0b0813] text-slate-100 p-4 sm:p-6 lg:p-8 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Header Banner */}
      <div className="max-w-[2100px] mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-[#181236]/90 to-purple-950/80 border border-indigo-500/20 backdrop-blur-xl shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold tracking-wide flex items-center gap-1.5">
                <Sparkles size={13} className="text-emerald-400" /> Complete Navigation System Specification
              </span>
              <span className="text-xs text-indigo-300/70 font-mono">
                AttendX Nova v2.5 (5-Frame Comparative Architecture)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              Responsive Navigation System
            </h1>
            <p className="text-sm text-indigo-200/70 max-w-3xl mt-1">
              5 side-by-side comparison frames: Mobile bottom nav reference, Collapsed 80px rail, Expanded 280px sidebar, Isolated micro-interaction tooltip, and Chatbot FAB breakpoint behavior.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 relative z-10">
            <button
              onClick={() => {
                setShowDesignSpecs(!showDesignSpecs);
                sounds.playHover();
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all duration-200 border ${
                showDesignSpecs
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20"
                  : "bg-white/10 hover:bg-white/15 text-white border-white/10"
              }`}
            >
              <Info size={14} /> {showDesignSpecs ? "Hide Design Token Specs" : "View Design Token Specs"}
            </button>
            <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 text-xs">
              <span className="px-2 py-1 text-indigo-300 font-mono text-[11px]">Active Tab:</span>
              <span className="px-2 py-1 rounded-lg bg-indigo-600 text-white font-medium">
                {activeTab}
              </span>
            </div>
          </div>
        </div>

        {/* Optional Specs Drawer */}
        <AnimatePresence>
          {showDesignSpecs && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mt-4"
            >
              <div className="p-5 rounded-2xl bg-[#120d26] border border-emerald-500/30 text-xs space-y-3 text-indigo-200">
                <h3 className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                  <Layers size={16} /> Design Tokens & Architectural Guidelines
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-3 rounded-xl bg-black/30 border border-white/5">
                    <span className="text-slate-400 block font-mono text-[10px] uppercase">Background Gradient</span>
                    <span className="font-semibold text-white">Deep Indigo-to-Violet Base</span>
                    <p className="text-[11px] text-slate-400 mt-1">
                      `from-[#13111C] via-[#1a103c] to-[#251249]` matching native bottom dock.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-black/30 border border-white/5">
                    <span className="text-slate-400 block font-mono text-[10px] uppercase">Accent Color</span>
                    <span className="font-semibold text-emerald-400">Mint Green (#10B981)</span>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Active tab top border accent, online dots, badge counts, and highlight states.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-black/30 border border-white/5">
                    <span className="text-slate-400 block font-mono text-[10px] uppercase">Radii & Spacing</span>
                    <span className="font-semibold text-white">16px Container / 12px Item / 8px Popover</span>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Outer card 16px (`rounded-2xl`), touch targets 12px (`rounded-xl`), micro-tooltips 8px.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-black/30 border border-white/5">
                    <span className="text-slate-400 block font-mono text-[10px] uppercase">Breakpoints & FAB</span>
                    <span className="font-semibold text-white">Mobile &lt;1024px / Desktop ≥1024px</span>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Mobile renders bottom dock + FAB; Desktop hides FAB and exposes Chat in sidebar Support.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 5 Side-by-side Frames Grid */}
      <div className="max-w-[2100px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 items-start">
        {/* ========================================================================= */}
        {/* FRAME 1 - Mobile (<1024px: Bottom Nav - existing, unchanged locked ref)   */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-mono font-bold tracking-wider text-emerald-400 uppercase bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
              Frame 1
            </span>
            <span className="text-xs text-indigo-300/80 font-medium truncate">
              &lt;1024px: Bottom Nav (existing, unchanged)
            </span>
          </div>

          <div className="w-full max-w-[390px] mx-auto h-[844px] rounded-[36px] bg-gradient-to-b from-[#13111C] via-[#1a103c] to-[#221247] p-3 border-[6px] border-slate-800/80 shadow-2xl relative flex flex-col justify-between overflow-hidden">
            {/* Phone Top Notch / Header Bar */}
            <div className="pt-2 px-4 pb-2 flex items-center justify-between text-[11px] text-white/70 font-mono border-b border-white/5">
              <span>9:41</span>
              <div className="w-20 h-4 bg-black/60 rounded-full flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-indigo-500/40" />
              </div>
              <div className="flex items-center gap-1">
                <span>5G</span>
                <span className="w-4 h-2 bg-emerald-400 rounded-xs inline-block" />
              </div>
            </div>

            {/* Mobile App Screen Mock Content */}
            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">AttendX Nova</h2>
                  <p className="text-xs text-indigo-300/70">Class Rep Dashboard</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-xs">
                  BJ
                </div>
              </div>

              {/* Sample Card on Mobile Screen */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                    <Clock size={12} /> Live Session Active
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">Hour 2 / 8</span>
                </div>
                <h3 className="text-sm font-bold text-white">Probability & Statistics</h3>
                <p className="text-xs text-slate-300">Krishna Prabha B Mam</p>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mt-2">
                  <div className="w-2/3 h-full bg-gradient-to-r from-emerald-400 to-teal-300" />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border border-indigo-500/20 text-xs text-indigo-200">
                <p className="font-semibold text-white mb-1">Locked Reference Dock</p>
                <p className="text-[11px] text-indigo-300/80 leading-relaxed">
                  Frame 1 preserves the bottom nav bar exactly as-is with dark indigo gradient, 6 tabs, mint-green top border accent, and current period banner info.
                </p>
              </div>
            </div>

            {/* FRAME 1 BOTTOM NAV BAR (Existing & Unchanged Reference) */}
            <div className="relative pt-2 pb-1 bg-gradient-to-t from-[#150f2e] via-[#1c123d] to-[#1a1136]/90 rounded-2xl border-t border-white/10 backdrop-blur-xl shadow-2xl">
              {/* Current Period Info + Live Clock Bar */}
              <div className="px-3 pb-2 mb-1 flex items-center justify-between text-[11px] border-b border-white/5">
                <div className="flex items-center gap-1.5 min-w-0 pr-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="font-semibold text-emerald-300 truncate">
                    Hour 2 — Probability and Statistics — Krishna Prabha B Mam
                  </span>
                </div>
                <span className="font-mono text-emerald-400 font-bold shrink-0 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-500/30">
                  {clockTime}
                </span>
              </div>

              {/* 6 Tabs */}
              <div className="grid grid-cols-6 gap-1 px-1">
                {/* Home - ACTIVE */}
                <button
                  onClick={() => handleItemClick("Home")}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all duration-300 ${
                    activeTab === "Home"
                      ? "bg-gradient-to-b from-indigo-600/90 to-purple-700/90 text-white -translate-y-2.5 shadow-lg shadow-indigo-950/80 border-t-2 border-emerald-400"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  <Home size={18} className={activeTab === "Home" ? "text-emerald-300" : ""} />
                  <span className="text-[10px] font-medium tracking-tight mt-0.5">
                    Home
                  </span>
                </button>

                {/* Mark */}
                <button
                  onClick={() => handleItemClick("Mark Attendance")}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all duration-300 ${
                    activeTab === "Mark Attendance"
                      ? "bg-gradient-to-b from-indigo-600/90 to-purple-700/90 text-white -translate-y-2.5 shadow-lg shadow-indigo-950/80 border-t-2 border-emerald-400"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  <CheckSquare size={18} className={activeTab === "Mark Attendance" ? "text-emerald-300" : ""} />
                  <span className="text-[10px] font-medium tracking-tight mt-0.5">
                    Mark
                  </span>
                </button>

                {/* Timetable */}
                <button
                  onClick={() => handleItemClick("Timetable")}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all duration-300 ${
                    activeTab === "Timetable"
                      ? "bg-gradient-to-b from-indigo-600/90 to-purple-700/90 text-white -translate-y-2.5 shadow-lg shadow-indigo-950/80 border-t-2 border-emerald-400"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  <Calendar size={18} className={activeTab === "Timetable" ? "text-emerald-300" : ""} />
                  <span className="text-[10px] font-medium tracking-tight mt-0.5">
                    Timetable
                  </span>
                </button>

                {/* Students */}
                <button
                  onClick={() => handleItemClick("Students")}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all duration-300 ${
                    activeTab === "Students"
                      ? "bg-gradient-to-b from-indigo-600/90 to-purple-700/90 text-white -translate-y-2.5 shadow-lg shadow-indigo-950/80 border-t-2 border-emerald-400"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  <Users size={18} className={activeTab === "Students" ? "text-emerald-300" : ""} />
                  <span className="text-[10px] font-medium tracking-tight mt-0.5">
                    Students
                  </span>
                </button>

                {/* Faculty */}
                <button
                  onClick={() => handleItemClick("Faculty")}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all duration-300 ${
                    activeTab === "Faculty"
                      ? "bg-gradient-to-b from-indigo-600/90 to-purple-700/90 text-white -translate-y-2.5 shadow-lg shadow-indigo-950/80 border-t-2 border-emerald-400"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  <GraduationCap size={18} className={activeTab === "Faculty" ? "text-emerald-300" : ""} />
                  <span className="text-[10px] font-medium tracking-tight mt-0.5">
                    Faculty
                  </span>
                </button>

                {/* Profile */}
                <button
                  onClick={() => handleItemClick("Profile")}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all duration-300 ${
                    activeTab === "Profile"
                      ? "bg-gradient-to-b from-indigo-600/90 to-purple-700/90 text-white -translate-y-2.5 shadow-lg shadow-indigo-950/80 border-t-2 border-emerald-400"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  <User size={18} className={activeTab === "Profile" ? "text-emerald-300" : ""} />
                  <span className="text-[10px] font-medium tracking-tight mt-0.5">
                    Profile
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* FRAME 2 - Desktop Sidebar, Collapsed (80px wide)                         */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-mono font-bold tracking-wider text-indigo-400 uppercase bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
              Frame 2
            </span>
            <span className="text-xs text-indigo-300/80 font-medium truncate">
              ≥1024px: Sidebar (Collapsed - 80px)
            </span>
          </div>

          <div className="w-full flex justify-center">
            <div className="w-[80px] h-[844px] rounded-2xl bg-gradient-to-b from-[#13111C] via-[#1a103c] to-[#251249] p-3 border border-white/10 shadow-2xl backdrop-blur-xl flex flex-col justify-between items-center relative overflow-hidden group">
              {/* Subtle accent vertical glow line */}
              <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-emerald-400/80 via-indigo-500/40 to-purple-500/10" />

              {/* TOP: Logo image placeholder & Expand toggle & Search */}
              <div className="w-full space-y-4 flex flex-col items-center">
                {/* Logo Image Placeholder (40x40, rounded 10px, dashed border, captioned attendx-nova-logo.svg) */}
                <div className="flex flex-col items-center gap-1 group/logo cursor-pointer relative">
                  <div className="w-[40px] h-[40px] rounded-[10px] border-2 border-dashed border-emerald-400/80 bg-emerald-950/40 flex items-center justify-center relative shadow-lg shadow-indigo-950/60">
                    <Sparkles size={18} className="text-emerald-400" />
                    <div className="absolute -right-1.5 -top-1.5 w-4 h-4 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center text-slate-300">
                      <ChevronRight size={10} />
                    </div>
                  </div>
                  <span className="text-[8px] font-mono text-emerald-400/90 tracking-tighter truncate max-w-[68px] text-center">
                    attendx-nova-logo.svg
                  </span>
                </div>

                {/* Search Icon */}
                <button
                  onMouseEnter={() => setHoveredItem("Search")}
                  className="w-11 h-11 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-white/5"
                  title="Search (Ctrl+D)"
                >
                  <Search size={18} />
                </button>

                <div className="w-8 h-[1px] bg-white/10 my-1" />

                {/* SECTION 1: GENERAL */}
                <div className="w-full space-y-1.5 flex flex-col items-center">
                  {/* Home */}
                  <button
                    onClick={() => handleItemClick("Home")}
                    onMouseEnter={() => setHoveredItem("Home")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Home"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Home size={18} />
                    {activeTab === "Home" && (
                      <span className="absolute -left-1.5 w-1 h-5 bg-emerald-400 rounded-r-full" />
                    )}
                  </button>

                  {/* Mark Attendance (with small notification dot) */}
                  <button
                    onClick={() => handleItemClick("Mark Attendance")}
                    onMouseEnter={() => setHoveredItem("Mark Attendance")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Mark Attendance"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <CheckSquare size={18} />
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-indigo-950" />
                  </button>

                  {/* Timetable */}
                  <button
                    onClick={() => handleItemClick("Timetable")}
                    onMouseEnter={() => setHoveredItem("Timetable")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Timetable"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Calendar size={18} />
                  </button>

                  {/* Analytics (with NEW badge dot) */}
                  <button
                    onClick={() => handleItemClick("Analytics")}
                    onMouseEnter={() => setHoveredItem("Analytics")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Analytics"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <BarChart3 size={18} />
                    <span className="absolute top-1.5 right-1.5 px-1 py-0.2 bg-emerald-500 text-slate-950 font-bold text-[8px] rounded font-mono">
                      NEW
                    </span>
                  </button>

                  {/* Students */}
                  <button
                    onClick={() => handleItemClick("Students")}
                    onMouseEnter={() => setHoveredItem("Students")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Students"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Users size={18} />
                  </button>

                  {/* Faculty */}
                  <button
                    onClick={() => handleItemClick("Faculty")}
                    onMouseEnter={() => setHoveredItem("Faculty")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Faculty"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <GraduationCap size={18} />
                  </button>
                </div>

                <div className="w-8 h-[1px] bg-white/10 my-1" />

                {/* SECTION 2: MY SPACE (Shared ONLY - Activity removed) */}
                <div className="w-full space-y-1.5 flex flex-col items-center">
                  <button
                    onClick={() => handleItemClick("Shared")}
                    onMouseEnter={() => setHoveredItem("Shared")}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center relative transition-all duration-200 ${
                      activeTab === "Shared"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                    title="Shared"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>

              {/* BOTTOM: Three-state Dark Mode Toggle & User Avatar */}
              <div className="w-full space-y-3 flex flex-col items-center pt-2 border-t border-white/10">
                {/* Dark Mode Three-state Toggle (Light/Dark/System) */}
                <button
                  onClick={() =>
                    setThemeMode(
                      themeMode === "light"
                        ? "dark"
                        : themeMode === "dark"
                        ? "system"
                        : "light"
                    )
                  }
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white flex flex-col items-center justify-center transition-all border border-white/5 relative"
                  title={`Appearance: ${themeMode.toUpperCase()} (Click to toggle Light/Dark/System)`}
                >
                  {themeMode === "light" && <Sun size={15} className="text-amber-300" />}
                  {themeMode === "dark" && <Moon size={15} className="text-indigo-300" />}
                  {themeMode === "system" && <Laptop size={15} className="text-emerald-300" />}
                  <span className="text-[7px] font-mono capitalize text-slate-400 leading-none mt-0.5">
                    {themeMode}
                  </span>
                </button>

                {/* User Avatar with Online Dot */}
                <div className="relative cursor-pointer group/user" title={`${showcaseName} (Class Rep)`}>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-indigo-600 p-0.5 shadow-md">
                    <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-xs font-bold text-white">
                      {showcaseInitials}
                    </div>
                  </div>
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#13111C]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* FRAME 3 - Desktop Sidebar, Expanded (280px wide)                          */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-mono font-bold tracking-wider text-purple-400 uppercase bg-purple-500/10 px-2.5 py-1 rounded-md border border-purple-500/20">
              Frame 3
            </span>
            <span className="text-xs text-indigo-300/80 font-medium truncate">
              ≥1024px: Sidebar
            </span>
          </div>

          <div className="w-full flex justify-center">
            <div className="w-[280px] h-[844px] rounded-2xl bg-gradient-to-b from-[#13111C] via-[#1a103c] to-[#251249] p-4 border border-white/10 shadow-2xl backdrop-blur-xl flex flex-col justify-between relative overflow-hidden">
              {/* Top border accent line */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 via-indigo-500 to-purple-500" />

              {/* TOP HEADER & SEARCH & SECTIONS */}
              <div className="space-y-4">
                {/* Header Logo Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* Logo Image (40x40, rounded 10px) */}
                    <div className="w-[40px] h-[40px] rounded-[10px] bg-white/10 border border-white/20 flex flex-col items-center justify-center shrink-0 shadow-md overflow-hidden p-1">
                      <img src="/attendx-nova-logo.svg" alt="AttendX Nova" className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-white text-sm leading-tight flex items-center gap-1">
                        AttendX Nova
                      </h3>
                      <span className="text-[10px] text-emerald-400 font-mono font-medium block">
                        Pro CR Suite
                      </span>
                    </div>
                  </div>

                  <button
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all shrink-0"
                    title="Collapse sidebar"
                  >
                    <ChevronLeft size={16} />
                  </button>
                </div>

                {/* Dev handoff caption */}
                <span className="text-[9px] font-mono text-emerald-400/80 block -mt-2 px-1">
                  Logo Asset: <code className="text-emerald-300">attendx-nova-logo.svg</code>
                </span>

                {/* Full Search Bar with ⌘D Hint Aligned Right */}
                <div className="relative flex items-center">
                  <Search size={15} className="absolute left-3 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search menu or CR tools..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-14 py-2 text-xs text-white placeholder-slate-400/70 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                  <div className="absolute right-2 px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono text-slate-300 border border-white/10 flex items-center gap-0.5">
                    <Command size={9} /> D
                  </div>
                </div>

                {/* NAVIGATION SECTIONS */}
                <div className="space-y-4 overflow-y-auto max-h-[480px] pr-1">
                  {/* SECTION 1: GENERAL */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold tracking-wider text-indigo-300/60 uppercase px-3 mb-1 block">
                      GENERAL
                    </span>

                    {/* Home - Active Item */}
                    <button
                      onClick={() => handleItemClick("Home")}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        activeTab === "Home"
                          ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-950/50"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs">
                        <Home size={17} className={activeTab === "Home" ? "text-emerald-300" : ""} />
                        <span>Home</span>
                      </div>
                      {activeTab === "Home" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      )}
                    </button>

                    {/* Mark Attendance (2) */}
                    <button
                      onClick={() => handleItemClick("Mark Attendance")}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        activeTab === "Mark Attendance"
                          ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-950/50"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs">
                        <CheckSquare size={17} className={activeTab === "Mark Attendance" ? "text-emerald-300" : ""} />
                        <span>Mark Attendance</span>
                      </div>
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        2
                      </span>
                    </button>

                    {/* Timetable (5) */}
                    <button
                      onClick={() => handleItemClick("Timetable")}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        activeTab === "Timetable"
                          ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-950/50"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs">
                        <Calendar size={17} className={activeTab === "Timetable" ? "text-emerald-300" : ""} />
                        <span>Timetable</span>
                      </div>
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        5
                      </span>
                    </button>

                    {/* Analytics (NEW pill badge properly aligned) */}
                    <button
                      onClick={() => handleItemClick("Analytics")}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        activeTab === "Analytics"
                          ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-950/50"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs min-w-0">
                        <BarChart3 size={17} className={activeTab === "Analytics" ? "text-emerald-300 shrink-0" : "shrink-0"} />
                        <span className="truncate">Analytics</span>
                      </div>
                      <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono text-[9px] rounded-full shrink-0">
                        NEW
                      </span>
                    </button>

                    {/* Students */}
                    <button
                      onClick={() => handleItemClick("Students")}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        activeTab === "Students"
                          ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-950/50"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs">
                        <Users size={17} className={activeTab === "Students" ? "text-emerald-300" : ""} />
                        <span>Students</span>
                      </div>
                    </button>

                    {/* Faculty */}
                    <button
                      onClick={() => handleItemClick("Faculty")}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        activeTab === "Faculty"
                          ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-950/50"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs">
                        <GraduationCap size={17} className={activeTab === "Faculty" ? "text-emerald-300" : ""} />
                        <span>Faculty</span>
                      </div>
                    </button>
                  </div>

                  {/* SECTION 2: MY SPACE (Shared ONLY, 8px gap) */}
                  <div className="space-y-1 pt-2">
                    <span className="text-[10px] font-semibold tracking-wider text-indigo-300/60 uppercase px-3 mb-1 block">
                      MY SPACE
                    </span>

                    <button
                      onClick={() => handleItemClick("Shared")}
                      className={`w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-all ${
                        activeTab === "Shared"
                          ? "bg-indigo-600 text-white font-medium"
                          : "text-slate-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <Share2 size={17} />
                      <span>Shared</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* BOTTOM FOOTER ROW */}
              <div className="pt-3 border-t border-white/10 space-y-3">
                {/* Working Three-State Dark Mode Switch (Light / Dark / System) */}
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/5">
                  <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                    {themeMode === "light" && <Sun size={14} className="text-amber-300" />}
                    {themeMode === "dark" && <Moon size={14} className="text-indigo-300" />}
                    {themeMode === "system" && <Laptop size={14} className="text-emerald-300" />}
                    Theme
                  </span>
                  <div className="flex items-center bg-black/40 p-0.5 rounded-lg border border-white/10 text-[9px] font-mono">
                    <button
                      onClick={() => setThemeMode("light")}
                      className={`px-1.5 py-0.5 rounded transition-all ${
                        themeMode === "light"
                          ? "bg-amber-500/30 text-amber-300 font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Light
                    </button>
                    <button
                      onClick={() => setThemeMode("dark")}
                      className={`px-1.5 py-0.5 rounded transition-all ${
                        themeMode === "dark"
                          ? "bg-indigo-600 text-white font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Dark
                    </button>
                    <button
                      onClick={() => setThemeMode("system")}
                      className={`px-1.5 py-0.5 rounded transition-all ${
                        themeMode === "system"
                          ? "bg-emerald-500/30 text-emerald-300 font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Sys
                    </button>
                  </div>
                </div>

                {/* User Profile Row (Avatar + "Boobesh J" + "Class Rep" + bell + logout) */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all border border-white/5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-emerald-500 to-indigo-600 p-0.5">
                        <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-xs font-bold text-white">
                          {showcaseInitials}
                        </div>
                      </div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate leading-snug">
                        {showcaseName}
                      </p>
                      <p className="text-[10px] text-emerald-400 font-mono truncate">
                        Class Rep
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 text-slate-400">
                    <button className="p-1 hover:text-white rounded-lg hover:bg-white/10 relative">
                      <Bell size={14} />
                      <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    </button>
                    <button className="p-1 hover:text-rose-400 rounded-lg hover:bg-white/10">
                      <LogOut size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* FRAME 4 - Hover Tooltip Micro-interaction (isolated)                     */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-mono font-bold tracking-wider text-teal-400 uppercase bg-teal-500/10 px-2.5 py-1 rounded-md border border-teal-500/20">
              Frame 4
            </span>
            <span className="text-xs text-indigo-300/80 font-medium truncate">
              Hover Tooltip Micro-interaction
            </span>
          </div>

          <div className="w-full h-[844px] rounded-2xl bg-gradient-to-b from-[#13111C] via-[#1a103c] to-[#251249] p-5 border border-white/10 shadow-2xl backdrop-blur-xl flex flex-col justify-between relative overflow-hidden">
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200 flex items-start gap-2.5">
                <MousePointer size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-white mb-0.5">Isolated Micro-interaction</p>
                  <p className="text-[11px] text-indigo-200/80">
                    Collapsed sidebar icon being hovered with popover sliding in with fade+scale entrance.
                  </p>
                </div>
              </div>

              {/* Selector to test different icon tooltips */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-indigo-300 uppercase tracking-wider block">
                  Hover Target:
                </span>
                <div className="flex flex-wrap gap-1">
                  {Object.keys(TOOLTIP_DATA).map((key) => (
                    <button
                      key={key}
                      onClick={() => setHoveredItem(key)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-all ${
                        hoveredItem === key
                          ? "bg-emerald-500 text-slate-950 font-bold shadow"
                          : "bg-white/5 hover:bg-white/10 text-indigo-200"
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>

              {/* Simulated Collapsed Rail + Floating Tooltip Popover */}
              <div className="relative mt-4 p-4 rounded-2xl bg-black/40 border border-white/10 flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  {/* Hovered Collapsed Icon Target */}
                  <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center relative ring-2 ring-emerald-400 shadow-xl shadow-indigo-950/80 shrink-0">
                    {hoveredItem === "Analytics" && <BarChart3 size={22} />}
                    {hoveredItem === "Home" && <Home size={22} />}
                    {hoveredItem === "Mark Attendance" && <CheckSquare size={22} />}
                    {hoveredItem === "Timetable" && <Calendar size={22} />}
                    {hoveredItem === "Students" && <Users size={22} />}
                    {hoveredItem === "Faculty" && <GraduationCap size={22} />}
                    {hoveredItem === "Shared" && <Share2 size={22} />}
                    {hoveredItem === "Chat" && <MessageSquare size={22} />}
                    {!TOOLTIP_DATA[hoveredItem] && <BarChart3 size={22} />}

                    <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2 h-2 bg-emerald-400 rotate-45" />
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase block">
                      Cursor Hovering: {hoveredItem}
                    </span>
                    <span className="text-xs text-slate-300">
                      Collapsed Icon Rail (80px)
                    </span>
                  </div>
                </div>

                {/* Floating Tooltip Popover Card (8px radius, dark surface, soft shadow) */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={hoveredItem}
                    initial={{ opacity: 0, x: -10, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -6, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="p-4 rounded-[8px] bg-[#181236] border border-indigo-400/40 shadow-2xl shadow-indigo-950/90 text-white relative"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles size={13} className="text-emerald-400" />
                        {TOOLTIP_DATA[hoveredItem]?.title || "Context Preview"}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    </div>

                    <p className="text-[11px] text-indigo-200/80 mb-2 italic">
                      {TOOLTIP_DATA[hoveredItem]?.subtitle}
                    </p>

                    <ul className="space-y-1.5 text-xs text-slate-200">
                      {TOOLTIP_DATA[hoveredItem]?.bullets.map((b, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-indigo-300/80">
              <p className="font-semibold text-white mb-0.5">Micro-interaction Specs</p>
              <p className="text-[11px]">
                8px radius popover, soft shadow, dark surface `#181236`, fade+scale entrance (`200ms`).
              </p>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* FRAME 5 - Chatbot FAB Behavior (annotation frame)                        */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-mono font-bold tracking-wider text-pink-400 uppercase bg-pink-500/10 px-2.5 py-1 rounded-md border border-pink-500/20">
              Frame 5
            </span>
            <span className="text-xs text-indigo-300/80 font-medium truncate">
              Chatbot FAB Behavior
            </span>
          </div>

          <div className="w-full h-[844px] rounded-2xl bg-gradient-to-b from-[#13111C] via-[#1a103c] to-[#251249] p-5 border border-white/10 shadow-2xl backdrop-blur-xl flex flex-col justify-between relative overflow-hidden">
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/20 text-xs text-pink-200 space-y-1">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <MessageSquare size={14} className="text-pink-400" /> Responsive FAB Logic
                </p>
                <p className="text-[11px] text-indigo-200/80">
                  Floating AI chatbot button is visible on mobile bottom-nav layout, but hidden on desktop sidebar layout where it is accessed via the sidebar Chat item.
                </p>
              </div>

              {/* State Comparison Card 1: Mobile (<1024px) */}
              <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase bg-emerald-500/20 px-2 py-0.5 rounded">
                    Mobile (&lt;1024px)
                  </span>
                  <span className="text-xs text-slate-300 flex items-center gap-1">
                    <Eye size={13} className="text-emerald-400" /> FAB Visible
                  </span>
                </div>
                <div className="h-16 rounded-xl bg-indigo-950/60 border border-white/5 p-2 flex items-end justify-end relative overflow-hidden">
                  <span className="text-[10px] text-slate-400 absolute top-2 left-2">Bottom Dock View</span>
                  {/* Pink/Magenta Floating FAB */}
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-pink-500/30 animate-bounce">
                    <Sparkles size={18} />
                  </div>
                </div>
              </div>

              {/* Annotation Connector Arrow */}
              <div className="flex flex-col items-center justify-center text-pink-400 py-1">
                <div className="px-3 py-1.5 rounded-xl bg-pink-950/80 border border-pink-500/40 text-[10px] font-mono text-center text-pink-200 shadow-md">
                  Desktop: chatbot accessed via sidebar Chat item, FAB hidden.
                </div>
                <ArrowRight size={18} className="rotate-90 text-pink-400 mt-1" />
              </div>

              {/* State Comparison Card 2: Desktop (≥1024px) */}
              <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase bg-indigo-500/20 px-2 py-0.5 rounded">
                    Desktop (≥1024px)
                  </span>
                  <span className="text-xs text-slate-300 flex items-center gap-1">
                    <EyeOff size={13} className="text-rose-400" /> FAB Hidden
                  </span>
                </div>
                <div className="rounded-xl bg-indigo-950/60 border border-white/5 p-2.5 space-y-1.5">
                  <span className="text-[10px] text-slate-400 block">Sidebar Support Item:</span>
                  <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-white flex items-center justify-between text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <MessageSquare size={16} className="text-emerald-400" />
                      <span>Chat</span>
                    </div>
                    <span className="px-1.5 py-0.2 bg-emerald-500 text-slate-950 font-bold text-[9px] rounded-full">
                      5
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-indigo-300/80 space-y-1">
              <p className="font-semibold text-white flex items-center gap-1">
                <Check size={14} className="text-emerald-400" /> Architectural Benefit
              </p>
              <p className="text-[11px]">
                Eliminates visual clutter on desktop screens while retaining full mobile floating access.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
