import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CalendarX,
  Plus,
  Search,
  Trash2,
  Edit2,
  Sparkles,
  Calendar as CalendarIcon,
  Check,
  RefreshCw,
  X,
  Tag,
  Building2,
  ShieldCheck,
  Palmtree,
  PartyPopper,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Layers,
} from "lucide-react";
import {
  useHolidays,
  holidayService,
  NormalizedHoliday,
  HolidayType,
} from "../utils/holidays";
import { YearSelector } from "../components/YearSelector";
import { HolidaySkeletonLoader } from "../components/HolidaySkeletonLoader";
import { HolidayErrorBoundary } from "../components/HolidayErrorBoundary";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { activityLog } from "../utils/activityLog";
import { toast } from "sonner";
import { format, parseISO, isAfter, isSameDay, differenceInDays } from "date-fns";

const COLOR_SWATCHES = [
  "#3b82f6", // Blue
  "#ec4899", // Pink
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
  "#ef4444", // Red
];

const AVAILABLE_YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

interface HolidaysPageProps {
  onClose?: () => void;
  isModal?: boolean;
}

export function HolidaysPage({ onClose, isModal = false }: HolidaysPageProps) {
  const currentActualYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentActualYear);

  // Use dynamic hook for selected year
  const { holidays, loading, lastFetched, status, error, refreshHolidays } = useHolidays(selectedYear);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<number | "all">("all");

  // Modal / Form state for Add Custom Holiday
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<NormalizedHoliday | null>(null);
  const [holidayToDelete, setHolidayToDelete] = useState<NormalizedHoliday | null>(null);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formColor, setFormColor] = useState(COLOR_SWATCHES[0]);
  const [formNote, setFormNote] = useState("");

  const resetForm = () => {
    setFormName("");
    const today = new Date();
    const ds = `${selectedYear}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    setFormDate(ds);
    setFormColor(COLOR_SWATCHES[Math.floor(Math.random() * COLOR_SWATCHES.length)]);
    setFormNote("");
    setEditingHoliday(null);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setShowAddModal(true);
    sounds.playClick();
    haptics.light();
  };

  const handleSubmitCustomHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Please enter a holiday title");
      return;
    }
    if (!formDate) {
      toast.error("Please select a valid date");
      return;
    }

    holidayService.addCustomHoliday({
      name: formName.trim(),
      date: formDate,
      color: formColor,
      note: formNote.trim(),
      country: "IN",
      state: "TN",
      isHoliday: true,
      type: "CUSTOM",
    });

    toast.success("Custom college holiday declared!");
    activityLog.add("holiday_added", `Declared custom holiday: ${formName.trim()}`);
    sounds.playSuccess();
    haptics.success();
    setShowAddModal(false);
    resetForm();
  };

  const handleConfirmDelete = () => {
    if (!holidayToDelete) return;
    const target = holidayToDelete;
    holidayService.deleteHoliday(target.id, target.name, target.date);
    toast.success(`Deleted holiday "${target.name}"`, {
      action: {
        label: "Undo",
        onClick: () => {
          holidayService.restoreHoliday(target.id);
          toast.info(`Restored "${target.name}"`);
        },
      },
    });
    activityLog.add("holiday_removed", `Deleted holiday: ${target.name}`);
    sounds.playClick();
    haptics.light();
    setHolidayToDelete(null);
  };

  // Filtered list
  const filteredHolidays = useMemo(() => {
    return holidays.filter((h) => {
      // Category filter
      if (selectedCategory !== "all") {
        if (selectedCategory === "tn_state" && h.state !== "TN") return false;
        if (selectedCategory === "national" && h.state !== "ALL") return false;
        if (selectedCategory === "custom" && !h.isCustom) return false;
        if (selectedCategory === "weekly" && h.type !== "WEEKLY_OFF") return false;
      }

      // Month filter
      if (selectedMonthFilter !== "all" && h.date) {
        const m = parseInt(h.date.split("-")[1], 10);
        if (m !== selectedMonthFilter) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = h.name.toLowerCase().includes(q);
        const matchLocal = h.localName?.toLowerCase().includes(q);
        const matchNote = h.note?.toLowerCase().includes(q);
        if (!matchName && !matchLocal && !matchNote) return false;
      }

      return true;
    });
  }, [holidays, selectedCategory, selectedMonthFilter, searchQuery]);

  // Next Upcoming Holiday logic
  const upcomingHoliday = useMemo(() => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const futureList = holidays.filter((h) => h.date && h.date >= todayStr && h.type !== "WEEKLY_OFF");
    futureList.sort((a, b) => a.date.localeCompare(b.date));
    return futureList[0] || null;
  }, [holidays]);

  // Statistics
  const stats = useMemo(() => {
    const total = holidays.length;
    const tnState = holidays.filter((h) => h.state === "TN").length;
    const national = holidays.filter((h) => h.state === "ALL" && h.type !== "WEEKLY_OFF").length;
    const custom = holidays.filter((h) => h.isCustom).length;
    return { total, tnState, national, custom };
  }, [holidays]);

  return (
    <HolidayErrorBoundary onReset={() => refreshHolidays()}>
      <div className={`w-full max-w-6xl mx-auto ${isModal ? "p-4" : "p-4 md:p-6"}`}>
        {/* Top Header & Year Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <CalendarX size={24} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white tracking-tight">Holiday Calendar</h1>
                {/* Reusable Year Selector */}
                <YearSelector
                  selectedYear={selectedYear}
                  onYearChange={(y) => {
                    setSelectedYear(y);
                    sounds.playClick();
                  }}
                  variant="dropdown"
                />
              </div>
              <p className="text-white/60 text-xs mt-0.5">
                Dynamic API integration for India (IN) & Tamil Nadu (TN) regional holidays
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Restore Deleted Button */}
            {holidayService.hasDeletedHolidays() && (
              <button
                type="button"
                onClick={() => {
                  holidayService.restoreAllHolidays();
                  sounds.playClick();
                  toast.success("Restored all deleted holidays");
                }}
                className="px-3.5 py-2 glass text-amber-300 hover:text-amber-200 border border-amber-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-500/20 transition-all"
                title="Restore all previously deleted holidays"
              >
                <RefreshCw size={13} />
                <span>Restore Deleted</span>
              </button>
            )}

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => {
                refreshHolidays();
                sounds.playClick();
                toast.info(`Fetching live holidays for ${selectedYear}...`);
              }}
              disabled={loading}
              className="px-3.5 py-2 glass text-white/80 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-white/15 transition-all disabled:opacity-50"
              title="Fetch latest updates from Holiday API"
            >
              <RefreshCw size={14} className={loading ? "animate-spin text-purple-400" : ""} />
              <span>Sync API</span>
            </button>

            {/* Add Custom Holiday */}
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:brightness-110 text-white rounded-xl text-xs font-semibold shadow-lg shadow-purple-500/30 flex items-center gap-2 transition-all"
            >
              <Plus size={15} />
              <span>Custom Holiday</span>
            </button>

            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 glass text-white/70 hover:text-white rounded-xl hover:bg-white/20 transition-all"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Sync Status Banner */}
        <div className="mb-6 rounded-2xl p-3 glass border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            {status === "live" ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                <CheckCircle2 size={13} /> Live API Synchronized
              </span>
            ) : status === "cached" ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold">
                <CheckCircle2 size={13} /> Local Cache Active
              </span>
            ) : status === "offline_cache" ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                <AlertTriangle size={13} /> Offline Cache
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">
                <AlertTriangle size={13} /> Holiday Data Unavailable
              </span>
            )}

            <span className="text-white/50 hidden sm:inline">|</span>
            <span className="text-white/60">
              {lastFetched
                ? `Holiday data last updated: ${format(parseISO(lastFetched), "MMM d, yyyy, hh:mm a")}`
                : "Not synced yet"}
            </span>
          </div>

          <div className="text-white/40 text-[11px] font-mono">
            Target Region: <span className="text-pink-300 font-semibold">IN-TN ({selectedYear})</span>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <HolidaySkeletonLoader />
        ) : (
        <>
          {/* Upcoming Holiday Spotlight Widget */}
          {upcomingHoliday && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 rounded-2xl p-5 bg-gradient-to-r from-purple-900/40 via-pink-900/30 to-amber-900/30 border border-pink-500/30 backdrop-blur-md relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-pink-500/30 flex-shrink-0">
                  🏖️
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-pink-300 bg-pink-500/25 px-2.5 py-0.5 rounded-full border border-pink-500/30">
                      Next Upcoming Holiday
                    </span>
                    <span className="text-white/50 text-xs flex items-center gap-1">
                      <Clock size={12} /> {upcomingHoliday.date}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white">{upcomingHoliday.name}</h2>
                  <p className="text-white/70 text-xs mt-0.5">
                    {upcomingHoliday.note || (upcomingHoliday.state === "TN" ? "Official Tamil Nadu State Holiday" : "National Indian Public Holiday")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end md:self-center">
                <div className="text-right glass px-4 py-2 rounded-2xl border border-white/15">
                  <p className="text-xs text-white/50 uppercase tracking-wider font-semibold">Countdown</p>
                  <p className="text-lg font-extrabold text-amber-300 font-mono">
                    {differenceInDays(parseISO(upcomingHoliday.date), new Date()) <= 0
                      ? "Today!"
                      : `${differenceInDays(parseISO(upcomingHoliday.date), new Date())} Days Away`}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Stats Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="glass-card rounded-2xl p-4 border border-white/10">
              <p className="text-white/50 text-xs uppercase tracking-wider font-medium">Selected Year</p>
              <p className="text-2xl font-bold text-white mt-1">{selectedYear}</p>
              <p className="text-white/40 text-[11px] mt-0.5">Active Academic Year</p>
            </div>

            <div className="glass-card rounded-2xl p-4 border border-purple-500/30 bg-purple-500/10">
              <p className="text-purple-300 text-xs uppercase tracking-wider font-medium">Total Holidays</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
              <p className="text-purple-200/60 text-[11px] mt-0.5">Dynamically Retrieved</p>
            </div>

            <div className="glass-card rounded-2xl p-4 border border-amber-500/30 bg-amber-500/10">
              <p className="text-amber-300 text-xs uppercase tracking-wider font-medium">TN State Offs</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.tnState}</p>
              <p className="text-amber-200/60 text-[11px] mt-0.5">Tamil Nadu Specific</p>
            </div>

            <div className="glass-card rounded-2xl p-4 border border-blue-500/30 bg-blue-500/10">
              <p className="text-blue-300 text-xs uppercase tracking-wider font-medium">National Offs</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.national}</p>
              <p className="text-blue-200/60 text-[11px] mt-0.5">All-India Holidays</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="glass-card rounded-2xl p-3 mb-6 border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              {/* Category tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
                {[
                  { id: "all", label: "All Holidays", icon: Layers },
                  { id: "tn_state", label: "Tamil Nadu (TN)", icon: Building2 },
                  { id: "national", label: "National (IN)", icon: ShieldCheck },
                  { id: "custom", label: "Custom Declared", icon: Palmtree },
                  { id: "weekly", label: "Sunday Offs", icon: CalendarIcon },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const isSel = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        sounds.playClick();
                        haptics.light();
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                        isSel
                          ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-purple-500/20"
                          : "text-white/70 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Icon size={14} />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Month Selector */}
              <select
                value={selectedMonthFilter}
                onChange={(e) => {
                  const val = e.target.value === "all" ? "all" : parseInt(e.target.value, 10);
                  setSelectedMonthFilter(val);
                  sounds.playClick();
                }}
                className="px-3 py-1.5 rounded-xl glass text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900/80 cursor-pointer w-full sm:w-auto"
              >
                <option value="all">All Months ({selectedYear})</option>
                {[
                  "January", "February", "March", "April", "May", "June",
                  "July", "August", "September", "October", "November", "December"
                ].map((mName, idx) => (
                  <option key={mName} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative w-full">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search holiday name or reason (e.g. Pongal, Republic Day, Diwali)..."
                className="w-full pl-10 pr-4 py-2 rounded-xl glass border border-white/10 text-white text-xs placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Holiday List Grid */}
          {filteredHolidays.length === 0 ? (
            <div className="text-center py-12 glass-card rounded-2xl border border-white/10">
              <AnimatedIcon icon={CalendarX} size={48} iconCls="text-white/30 mx-auto mb-3" anim="float" />
              <p className="text-white font-medium text-base">No matching holidays found</p>
              <p className="text-white/50 text-xs mt-1 max-w-sm mx-auto">
                No holidays recorded for year {selectedYear} under the current filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredHolidays.map((h) => {
                const color = h.color || "#8b5cf6";
                const isTn = h.state === "TN";
                const isCustom = h.isCustom;

                return (
                  <motion.div
                    key={h.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="rounded-2xl p-4 relative overflow-hidden group transition-all hover:border-white/30"
                    style={{
                      background: `linear-gradient(135deg, ${color}20, ${color}08)`,
                      border: `1px solid ${color}35`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-base font-bold flex-shrink-0"
                          style={{ background: `${color}35`, border: `1px solid ${color}60` }}
                        >
                          {isCustom ? "🏫" : isTn ? "🌴" : "🏛️"}
                        </div>
                        <div>
                          <h3 className="text-white font-semibold text-sm leading-snug">{h.name}</h3>
                          <span className="text-[11px] font-mono font-medium text-purple-200/90 block mt-0.5">
                            {h.date ? format(parseISO(h.date), "EEEE, MMM d, yyyy") : "Date Unspecified"}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setHolidayToDelete(h);
                          sounds.playClick();
                          haptics.light();
                        }}
                        className="p-1.5 rounded-lg glass text-red-400 hover:text-red-300 hover:bg-red-500/20 transition-all opacity-80 group-hover:opacity-100"
                        title={`Delete holiday "${h.name}"`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {h.note && (
                      <p className="text-white/60 text-xs mt-2 bg-black/25 p-2 rounded-xl line-clamp-2">
                        {h.note}
                      </p>
                    )}

                    <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                      <span className="font-medium flex items-center gap-1 text-white/60">
                        <Tag size={11} style={{ color }} />
                        {isCustom ? "Custom College Off" : isTn ? "Tamil Nadu Regional" : "National Holiday"}
                      </span>

                      {isTn ? (
                        <span className="text-amber-300 font-semibold flex items-center gap-1 bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30">
                          TN State
                        </span>
                      ) : isCustom ? (
                        <span className="text-purple-300 font-semibold bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/30">
                          Declared
                        </span>
                      ) : (
                        <span className="text-blue-300 font-semibold bg-blue-500/20 px-2 py-0.5 rounded-full border border-blue-500/30">
                          National
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add Custom Holiday Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAddModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-[80] flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-3xl p-6 max-w-md w-full border border-white/20 shadow-2xl relative my-8"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                    <CalendarX size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Declare College Holiday</h2>
                    <p className="text-white/50 text-xs">Add custom day off for year {selectedYear}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-2 rounded-xl glass text-white/70 hover:text-white hover:bg-white/20 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmitCustomHoliday} className="space-y-4">
                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Holiday Title *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Founder's Day / College Cultural Festival"
                    className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/15 text-white text-sm placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400"
                    required
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/15 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900/90"
                    required
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Theme Color
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setFormColor(c)}
                        className={`w-7 h-7 rounded-full transition-transform ${
                          formColor === c ? "scale-125 ring-2 ring-white" : "hover:scale-110"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Reason / Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    placeholder="e.g. Declared by Principal / Special Holiday"
                    className="w-full px-3.5 py-2 rounded-xl glass border border-white/15 text-white text-xs placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2.5 glass text-white/70 hover:text-white rounded-xl text-xs font-semibold hover:bg-white/15 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:brightness-110 text-white rounded-xl text-xs font-semibold shadow-lg shadow-purple-500/30 flex items-center gap-1.5 transition-all"
                  >
                    <Check size={14} />
                    <span>Confirm Declaration</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {holidayToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHolidayToDelete(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[90] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-3xl p-6 max-w-sm w-full border border-white/20 shadow-2xl relative"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400 flex-shrink-0">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Delete Holiday</h3>
                  <p className="text-white/50 text-xs">Confirm removal from calendar</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 mb-6 space-y-1">
                <p className="text-white font-semibold text-sm">{holidayToDelete.name}</p>
                <p className="text-purple-300 font-mono text-xs">
                  {holidayToDelete.date ? format(parseISO(holidayToDelete.date), "EEEE, MMMM d, yyyy") : "Date Unspecified"}
                </p>
                {holidayToDelete.note && (
                  <p className="text-white/60 text-xs mt-1 italic">{holidayToDelete.note}</p>
                )}
              </div>

              <p className="text-white/60 text-xs mb-6">
                Are you sure you want to delete this holiday? You can restore it anytime using the "Restore Deleted" button.
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setHolidayToDelete(null)}
                  className="px-4 py-2.5 glass text-white/70 hover:text-white rounded-xl text-xs font-semibold hover:bg-white/15 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-semibold shadow-lg shadow-red-500/30 flex items-center gap-1.5 transition-all"
                >
                  <Trash2 size={14} />
                  <span>Delete Holiday</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </HolidayErrorBoundary>
  );
}

export default HolidaysPage;
