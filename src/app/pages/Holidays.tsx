import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CalendarX,
  Plus,
  Search,
  Trash2,
  Edit2,
  Sparkles,
  Calendar,
  Info,
  Check,
  RefreshCw,
  X,
  Tag,
  Clock,
  Building2,
  ChevronRight,
  Filter,
  ShieldCheck,
  Palmtree,
  PartyPopper,
} from "lucide-react";
import {
  useHolidays,
  holidayManager,
  Holiday,
  HolidayType,
  HolidayCategory,
} from "../utils/holidays";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { activityLog } from "../utils/activityLog";
import { toast } from "sonner";

const COLOR_SWATCHES = [
  "#3b82f6", // Blue
  "#ec4899", // Pink
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
  "#ef4444", // Red
];

const CATEGORIES: { id: HolidayCategory | "all"; label: string; icon: any }[] = [
  { id: "all", label: "All Holidays", icon: CalendarX },
  { id: "government", label: "Government (TN)", icon: Building2 },
  { id: "festival", label: "Festivals", icon: PartyPopper },
  { id: "academic", label: "Academic / Weekly", icon: Calendar },
  { id: "custom", label: "Custom Declared", icon: Palmtree },
];

interface HolidaysPageProps {
  onClose?: () => void;
  isModal?: boolean;
}

export function HolidaysPage({ onClose, isModal = false }: HolidaysPageProps) {
  const holidays = useHolidays();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<HolidayCategory | "all">("all");
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<number | "all">("all");

  // Modal / Form state for Add/Edit
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<HolidayType>("one-time");
  const [formCategory, setFormCategory] = useState<HolidayCategory>("custom");
  const [formDate, setFormDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formWeekday, setFormWeekday] = useState<number>(0); // 0=Sun
  const [formMonth, setFormMonth] = useState<number>(new Date().getMonth() + 1);
  const [formDay, setFormDay] = useState<number>(new Date().getDate());
  const [formColor, setFormColor] = useState(COLOR_SWATCHES[4]);
  const [formNote, setFormNote] = useState("");

  const resetForm = () => {
    setFormName("");
    setFormType("one-time");
    setFormCategory("custom");
    const today = new Date();
    const ds = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    setFormDate(ds);
    setFormEndDate(ds);
    setFormWeekday(0);
    setFormMonth(today.getMonth() + 1);
    setFormDay(today.getDate());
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

  const handleOpenEditModal = (h: Holiday) => {
    setEditingHoliday(h);
    setFormName(h.name);
    setFormType(h.type);
    setFormCategory(h.category || (h.isGovernment ? "government" : "custom"));
    setFormDate(h.date || "");
    setFormEndDate(h.endDate || h.date || "");
    setFormWeekday(h.weekday ?? 0);
    setFormMonth(h.month ?? new Date().getMonth() + 1);
    setFormDay(h.day ?? new Date().getDate());
    setFormColor(h.color || COLOR_SWATCHES[0]);
    setFormNote(h.note || "");
    setShowAddModal(true);
    sounds.playClick();
    haptics.light();
  };

  const handleSubmitHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Please enter a holiday name");
      return;
    }

    const payload = {
      name: formName.trim(),
      type: formType,
      category: formCategory,
      color: formColor,
      note: formNote.trim(),
      isGovernment: formCategory === "government",
      ...(formType === "one-time" ? { date: formDate } : {}),
      ...(formType === "range" ? { date: formDate, endDate: formEndDate || formDate } : {}),
      ...(formType === "weekly" ? { weekday: formWeekday } : {}),
      ...(formType === "annual" ? { month: formMonth, day: formDay } : {}),
    };

    if (editingHoliday) {
      holidayManager.update(editingHoliday.id, payload);
      toast.success("Holiday updated!");
      activityLog.add("holiday_added", `Updated holiday: ${formName.trim()}`);
    } else {
      holidayManager.add(payload);
      toast.success("New holiday declared!");
      activityLog.add("holiday_added", `Declared holiday: ${formName.trim()}`);
    }

    sounds.playSuccess();
    haptics.success();
    setShowAddModal(false);
    resetForm();
  };

  const handleDeleteHoliday = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}"?`)) {
      holidayManager.delete(id);
      toast.success("Holiday removed");
      sounds.playClick();
      haptics.light();
    }
  };

  const handleResetDefaults = () => {
    if (confirm("Reset holidays to official Tamil Nadu Government defaults?")) {
      holidayManager.resetToDefaults();
      toast.success("Holidays reset to TN Govt defaults!");
      sounds.playSuccess();
      haptics.success();
    }
  };

  // Filtered list
  const filteredHolidays = useMemo(() => {
    return holidays.filter((h) => {
      // Category filter
      if (selectedCategory !== "all") {
        const cat = h.category || (h.isGovernment ? "government" : "custom");
        if (cat !== selectedCategory) return false;
      }

      // Month filter
      if (selectedMonthFilter !== "all") {
        if (h.type === "annual" && h.month !== selectedMonthFilter) return false;
        if (h.type === "one-time" && h.date) {
          const m = parseInt(h.date.split("-")[1], 10);
          if (m !== selectedMonthFilter) return false;
        }
        if (h.type === "range" && h.date) {
          const sm = parseInt(h.date.split("-")[1], 10);
          const em = h.endDate ? parseInt(h.endDate.split("-")[1], 10) : sm;
          if (selectedMonthFilter < sm || selectedMonthFilter > em) return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = h.name.toLowerCase().includes(q);
        const matchNote = h.note?.toLowerCase().includes(q);
        if (!matchName && !matchNote) return false;
      }

      return true;
    });
  }, [holidays, selectedCategory, selectedMonthFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = holidays.length;
    const govt = holidays.filter((h) => h.isGovernment || h.category === "government").length;
    const custom = holidays.filter((h) => !h.isGovernment && h.category === "custom").length;
    const todayHol = holidayManager.getTodayHoliday();
    return { total, govt, custom, todayHol };
  }, [holidays]);

  return (
    <div className={`w-full max-w-6xl mx-auto ${isModal ? "p-4" : "p-4 md:p-6"}`}>
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <CalendarX size={20} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                Holiday Management
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30">
                  Tamil Nadu & Custom
                </span>
              </h1>
              <p className="text-white/60 text-xs">
                Official Government holidays, festival calendars & custom declared days off
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 glass text-white/80 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-white/15 transition-all"
            title="Reset to official Tamil Nadu Government defaults"
          >
            <RefreshCw size={14} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:brightness-110 text-white rounded-xl text-sm font-semibold shadow-lg shadow-purple-500/30 flex items-center gap-2 transition-all"
          >
            <Plus size={16} />
            <span>Declare Holiday</span>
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

      {/* Today's Holiday Alert Banner (if active today) */}
      {stats.todayHol && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 rounded-2xl p-4 bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-indigo-500/20 border border-pink-500/40 backdrop-blur-md flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/30 border border-pink-400/40 flex items-center justify-center text-pink-300 text-2xl">
              🏖️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-pink-300 bg-pink-500/30 px-2 py-0.5 rounded-full">
                  Today is a Holiday
                </span>
                <span className="text-white/60 text-xs">No classes scheduled</span>
              </div>
              <h2 className="text-lg font-bold text-white mt-0.5">{stats.todayHol.name}</h2>
              {stats.todayHol.note && (
                <p className="text-white/70 text-xs mt-0.5">{stats.todayHol.note}</p>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="glass-card rounded-2xl p-4 border border-white/10">
          <p className="text-white/50 text-xs uppercase tracking-wider font-medium">Total Configured</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
          <p className="text-white/40 text-[11px] mt-0.5">Active holiday entries</p>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-blue-500/30 bg-blue-500/10">
          <p className="text-blue-300 text-xs uppercase tracking-wider font-medium">TN Government</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.govt}</p>
          <p className="text-blue-200/60 text-[11px] mt-0.5">Official state holidays</p>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-purple-500/30 bg-purple-500/10">
          <p className="text-purple-300 text-xs uppercase tracking-wider font-medium">Custom Declared</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.custom}</p>
          <p className="text-purple-200/60 text-[11px] mt-0.5">User-added days off</p>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-emerald-500/30 bg-emerald-500/10">
          <p className="text-emerald-300 text-xs uppercase tracking-wider font-medium">Weekly Offs</p>
          <p className="text-2xl font-bold text-white mt-1">
            {holidays.filter((h) => h.type === "weekly").length}
          </p>
          <p className="text-emerald-200/60 text-[11px] mt-0.5">Recurring weekly days</p>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="glass-card rounded-2xl p-3 mb-6 border border-white/10 space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
            {CATEGORIES.map((cat) => {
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

          {/* Month Selector Dropdown */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={selectedMonthFilter}
              onChange={(e) => {
                const val = e.target.value === "all" ? "all" : parseInt(e.target.value, 10);
                setSelectedMonthFilter(val);
                sounds.playClick();
              }}
              className="px-3 py-1.5 rounded-xl glass text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400/50 bg-gray-900/80 cursor-pointer w-full sm:w-auto"
            >
              <option value="all">All Months</option>
              <option value={1}>January</option>
              <option value={2}>February</option>
              <option value={3}>March</option>
              <option value={4}>April</option>
              <option value={5}>May</option>
              <option value={6}>June</option>
              <option value={7}>July</option>
              <option value={8}>August</option>
              <option value={9}>September</option>
              <option value={10}>October</option>
              <option value={11}>November</option>
              <option value={12}>December</option>
            </select>
          </div>
        </div>

        {/* Search input */}
        <div className="relative w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search holiday name or notes (e.g. Pongal, Deepavali)..."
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

      {/* Holiday Grid / List */}
      {filteredHolidays.length === 0 ? (
        <div className="text-center py-12 glass-card rounded-2xl border border-white/10">
          <AnimatedIcon icon={CalendarX} size={48} iconCls="text-white/30 mx-auto mb-3" anim="float" />
          <p className="text-white font-medium text-base">No holidays found</p>
          <p className="text-white/50 text-xs mt-1 max-w-sm mx-auto">
            Try adjusting your search query or category filters, or declare a new custom holiday.
          </p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="mt-4 px-4 py-2 bg-purple-600 text-white text-xs font-semibold rounded-xl hover:bg-purple-500 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus size={14} /> Declare Holiday
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredHolidays.map((h) => {
            const color = h.color || "#8b5cf6";
            const isGovt = h.isGovernment || h.category === "government";

            // Format date display
            let dateBadge = "";
            if (h.type === "annual") {
              const monthNames = [
                "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
              ];
              dateBadge = `Annual: ${monthNames[(h.month || 1) - 1]} ${h.day}`;
            } else if (h.type === "one-time") {
              dateBadge = h.date || "One-time";
            } else if (h.type === "range") {
              dateBadge = `${h.date} to ${h.endDate || h.date}`;
            } else if (h.type === "weekly") {
              const weekdays = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
              dateBadge = `Every ${weekdays[h.weekday ?? 0]}`;
            }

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
                  <div className="flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                      style={{ background: `${color}40`, border: `1px solid ${color}60` }}
                    >
                      {isGovt ? "🏛️" : h.category === "festival" ? "🎆" : "🏖️"}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold text-sm leading-snug">{h.name}</h3>
                      <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-white/10 text-white/80 inline-block mt-0.5">
                        {dateBadge}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(h)}
                      className="p-1.5 rounded-lg glass text-white/70 hover:text-white hover:bg-white/20 transition-all"
                      title="Edit holiday"
                    >
                      <Edit2 size={13} />
                    </button>
                    {!h.id.startsWith("govt_def_") && (
                      <button
                        type="button"
                        onClick={() => handleDeleteHoliday(h.id, h.name)}
                        className="p-1.5 rounded-lg glass text-red-400 hover:text-red-300 hover:bg-red-500/20 transition-all"
                        title="Delete holiday"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {h.note && (
                  <p className="text-white/60 text-xs mt-2 bg-black/20 p-2 rounded-xl line-clamp-2">
                    {h.note}
                  </p>
                )}

                <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">
                  <span className="capitalize font-medium flex items-center gap-1">
                    <Tag size={10} style={{ color }} />
                    {h.category || (isGovt ? "Government" : "Custom")}
                  </span>
                  {isGovt ? (
                    <span className="text-blue-300 font-semibold flex items-center gap-1">
                      <ShieldCheck size={12} /> Official TN Govt
                    </span>
                  ) : (
                    <span className="text-purple-300 font-medium">Custom Day Off</span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Holiday Modal Popover */}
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
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                    <CalendarX size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      {editingHoliday ? "Edit Holiday" : "Declare New Holiday"}
                    </h2>
                    <p className="text-white/50 text-xs">Configure day off schedule & notes</p>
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

              <form onSubmit={handleSubmitHoliday} className="space-y-4">
                {/* Holiday Name */}
                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Holiday Title *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. College Sports Day / Local Festival"
                    className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/15 text-white text-sm placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400"
                    required
                  />
                </div>

                {/* Type Selector */}
                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Repeat Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "one-time", label: "Single Day" },
                      { id: "range", label: "Multi-day Range" },
                      { id: "annual", label: "Annual Recurring" },
                      { id: "weekly", label: "Weekly Off" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setFormType(t.id as HolidayType);
                          sounds.playClick();
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                          formType === t.id
                            ? "bg-purple-600 text-white font-semibold ring-2 ring-purple-400"
                            : "glass text-white/70 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional Fields depending on Type */}
                {formType === "one-time" && (
                  <div>
                    <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                      Date
                    </label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/15 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900/90"
                      required
                    />
                  </div>
                )}

                {formType === "range" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={formDate}
                        onChange={(e) => setFormDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass border border-white/15 text-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900/90"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                        End Date
                      </label>
                      <input
                        type="date"
                        value={formEndDate}
                        onChange={(e) => setFormEndDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass border border-white/15 text-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900/90"
                        required
                      />
                    </div>
                  </div>
                )}

                {formType === "annual" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                        Month
                      </label>
                      <select
                        value={formMonth}
                        onChange={(e) => setFormMonth(parseInt(e.target.value, 10))}
                        className="w-full px-3 py-2.5 rounded-xl glass border border-white/15 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900"
                      >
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
                    <div>
                      <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                        Day of Month
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={formDay}
                        onChange={(e) => setFormDay(parseInt(e.target.value, 10))}
                        className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/15 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-400"
                        required
                      />
                    </div>
                  </div>
                )}

                {formType === "weekly" && (
                  <div>
                    <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                      Weekday
                    </label>
                    <select
                      value={formWeekday}
                      onChange={(e) => setFormWeekday(parseInt(e.target.value, 10))}
                      className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/15 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900"
                    >
                      {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((dName, idx) => (
                        <option key={dName} value={idx}>
                          Every {dName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Category & Color */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                      Category
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as HolidayCategory)}
                      className="w-full px-3 py-2.5 rounded-xl glass border border-white/15 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-900"
                    >
                      <option value="custom">Custom</option>
                      <option value="government">Government</option>
                      <option value="festival">Festival</option>
                      <option value="academic">Academic</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                      Theme Color
                    </label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {COLOR_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setFormColor(c)}
                          className={`w-6 h-6 rounded-full transition-transform ${
                            formColor === c ? "scale-125 ring-2 ring-white" : "hover:scale-110"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Optional Note */}
                <div>
                  <label className="block text-white/70 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Note / Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    placeholder="e.g. Declared by Principal / Semester Break"
                    className="w-full px-3.5 py-2 rounded-xl glass border border-white/15 text-white text-xs placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                {/* Submit buttons */}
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
                    <span>{editingHoliday ? "Save Changes" : "Confirm Declaration"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default HolidaysPage;
