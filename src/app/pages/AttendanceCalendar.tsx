import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CircleCheck,
  CircleX,
  Briefcase,
  Coffee,
  Search,
  ArrowLeft,
  CalendarOff,
  Filter,
  Users,
  Clock,
  BookOpen,
  X,
  Sparkles,
  FileSpreadsheet,
  FileText,
  Download,
  CalendarX,
} from "lucide-react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isWeekend,
  parseISO,
} from "date-fns";
import { useNavigate } from "react-router";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { storage } from "../utils/storage";
import { facultyStorage } from "../utils/facultyStorage";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { exportDailyAttendanceCSV, exportDailyAttendancePDF, getReportMetadata } from "../utils/dailyReportExporter";
import { useHolidays, holidayService } from "../utils/holidays";
import { YearSelector } from "../components/YearSelector";

type StatusTab = "all" | "present" | "absent" | "onduty" | "leave";

export function AttendanceCalendar() {
  const navigate = useNavigate();

  // State
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<Record<string, any>>({});
  const [selectedClass, setSelectedClass] = useState<string>("All Classes");
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusTab>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showDetailPanel, setShowDetailPanel] = useState<boolean>(true);

  // Dynamic Holidays for active view year
  const currentYear = currentMonth.getFullYear();
  const { holidays, loading: holidaysLoading } = useHolidays(currentYear);

  // Load data
  useEffect(() => {
    const loadedStudents = storage.getStudents();
    setStudents(loadedStudents);

    const allAttendance = storage.getAttendance();
    setAttendanceData(allAttendance);

    // Determine available classes for role-based scoping
    const setup = (() => {
      try {
        return JSON.parse(localStorage.getItem("setupData") || "{}");
      } catch {
        return {};
      }
    })();
    const user = (() => {
      try {
        return JSON.parse(localStorage.getItem("user") || "{}");
      } catch {
        return {};
      }
    })();

    const classSet = new Set<string>();
    if (setup.className) classSet.add(setup.className);
    if (Array.isArray(setup.classes)) {
      setup.classes.forEach((c: string) => classSet.add(c));
    }

    // Faculty assigned classes
    if (user.assignedClasses && Array.isArray(user.assignedClasses)) {
      user.assignedClasses.forEach((c: string) => classSet.add(c));
    }
    const allFaculty = facultyStorage.getAll();
    allFaculty.forEach((f) => {
      if (f.assignedClasses) {
        f.assignedClasses.forEach((c) => classSet.add(c));
      }
    });

    // Check attendance records for class IDs
    Object.values(allAttendance).forEach((rec: any) => {
      if (rec.className) classSet.add(rec.className);
      if (rec.classId) classSet.add(rec.classId);
    });

    const classesList = Array.from(classSet).filter(Boolean);
    setAvailableClasses(classesList);
    if (classesList.length > 0) {
      setSelectedClass(classesList[0]);
    }
  }, []);

  // Filter dates for the month view grid
  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  // Handle month navigation
  const handlePrevMonth = () => {
    sounds.playClick();
    haptics.light();
    setCurrentMonth((prev) => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    sounds.playClick();
    haptics.light();
    setCurrentMonth((prev) => addMonths(prev, 1));
  };

  const handleToday = () => {
    sounds.playClick();
    haptics.light();
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(today);
    setShowDetailPanel(true);
  };

  const handleSelectDate = (date: Date) => {
    sounds.playClick();
    haptics.light();
    setSelectedDate(date);
    setShowDetailPanel(true);
    setStatusFilter("all");
    setSearchQuery("");
  };

  // Selected date key format
  const dateKey = selectedDate ? format(selectedDate, "yyyy-MM-dd") : "";
  const dayRecord = dateKey ? attendanceData[dateKey] : null;

  // Process day attendance records
  const dayStats = useMemo(() => {
    if (!dayRecord || !Array.isArray(dayRecord.records) || dayRecord.records.length === 0) {
      return null;
    }

    let present = 0;
    let absent = 0;
    let onduty = 0;
    let leave = 0;

    const studentMap = new Map(students.map((s) => [s.id, s]));

    const processedStudents = dayRecord.records.map((r: any) => {
      const studentInfo = studentMap.get(r.studentId) || {
        name: r.studentName || "Unknown Student",
        rollNo: r.rollNo || r.studentId,
        category: "General",
      };

      const status = r.status as "present" | "absent" | "onduty" | "leave" | "other";

      if (status === "present") present++;
      else if (status === "absent") absent++;
      else if (status === "onduty") onduty++;
      else if (status === "leave") leave++;

      return {
        id: r.studentId,
        name: studentInfo.name,
        rollNo: studentInfo.rollNo || r.studentId,
        category: studentInfo.category,
        status,
      };
    });

    const total = dayRecord.records.length;

    return {
      total,
      present,
      absent,
      onduty,
      leave,
      presentPct: Math.round((present / total) * 100),
      absentPct: Math.round((absent / total) * 100),
      ondutyPct: Math.round((onduty / total) * 100),
      subject: dayRecord.subject || dayRecord.subjectName || null,
      period: dayRecord.period || dayRecord.hour || null,
      savedAt: dayRecord.savedAt ? format(parseISO(dayRecord.savedAt), "hh:mm a") : null,
      students: processedStudents,
    };
  }, [dayRecord, students]);

  // Filter students list for selected day
  const filteredStudents = useMemo(() => {
    if (!dayStats) return [];

    return dayStats.students.filter((st: any) => {
      const matchesStatus =
        statusFilter === "all" ? true : st.status === statusFilter;
      const matchesSearch =
        st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        st.rollNo.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [dayStats, statusFilter, searchQuery]);

  const handleExportSelectedDateCSV = () => {
    if (!dateKey || !dayStats) return;
    const meta = getReportMetadata();
    const attendanceMap: Record<string, any> = {};
    dayStats.students.forEach((s: any) => {
      attendanceMap[s.id] = s.status;
    });
    exportDailyAttendanceCSV({
      dateStr: dateKey,
      students: dayStats.students,
      attendanceMap,
      ...meta,
    });
  };

  const handleExportSelectedDatePDF = () => {
    if (!dateKey || !dayStats) return;
    const meta = getReportMetadata();
    const attendanceMap: Record<string, any> = {};
    dayStats.students.forEach((s: any) => {
      attendanceMap[s.id] = s.status;
    });
    exportDailyAttendancePDF({
      dateStr: dateKey,
      students: dayStats.students,
      attendanceMap,
      ...meta,
    });
  };

  return (
    <div className="min-h-screen p-4 md:p-6 space-y-6 pb-28 text-white">
      {/* Header & Controls */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate("/app/analytics")}
            className="glass p-2.5 rounded-xl text-white/80 hover:text-white transition-colors"
            title="Back to Analytics"
          >
            <ArrowLeft size={20} />
          </motion.button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CalendarIcon className="text-purple-400" size={24} />
              Attendance Calendar
            </h1>
            <p className="text-white/60 text-xs sm:text-sm">
              Monthly overview & daily attendance logs
            </p>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
          {/* Year Selector */}
          <YearSelector
            selectedYear={currentYear}
            onYearChange={(y) => {
              setCurrentMonth(new Date(y, currentMonth.getMonth(), 1));
              sounds.playClick();
            }}
            variant="compact"
          />

          {/* Class Selector Dropdown (if multiple classes exist) */}
          {availableClasses.length > 1 && (
            <div className="relative">
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  sounds.playClick();
                }}
                className="glass-strong border border-white/20 text-white text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-purple-400 bg-purple-950/80 cursor-pointer"
              >
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls} className="bg-slate-900 text-white">
                    Class: {cls}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Jump to Today Button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleToday}
            className="glass px-3 py-2 rounded-xl text-xs font-semibold text-purple-300 hover:text-white hover:bg-purple-600/30 transition-all flex items-center gap-1.5"
          >
            <Sparkles size={14} />
            Today
          </motion.button>

          {/* Manage Holidays Button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/app/holidays")}
            className="glass px-3 py-2 rounded-xl text-xs font-semibold text-pink-300 border border-pink-500/30 hover:bg-pink-600/20 transition-all flex items-center gap-1.5"
          >
            <CalendarX size={14} />
            Holidays
          </motion.button>
        </div>
      </motion.div>

      {/* Main Grid + Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Calendar Grid (7 cols on LG) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-7 space-y-4"
        >
          {/* Month Header Navigation & Year Selector */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-strong rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border border-white/10"
          >
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                {format(currentMonth, "MMMM")}
              </h2>
              {/* Year Dropdown in Month Header */}
              <select
                value={currentMonth.getFullYear()}
                onChange={(e) => {
                  const y = parseInt(e.target.value, 10);
                  const newDate = new Date(currentMonth);
                  newDate.setFullYear(y);
                  setCurrentMonth(newDate);
                  sounds.playClick();
                }}
                className="bg-purple-900/60 border border-purple-500/40 text-purple-200 text-sm font-bold px-2.5 py-1 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer"
              >
                {[2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
                  <option key={y} value={y} className="bg-gray-900 text-white">
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={handlePrevMonth}
                className="glass p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10"
                title="Previous Month"
              >
                <ChevronLeft size={18} />
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={handleNextMonth}
                className="glass p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10"
                title="Next Month"
              >
                <ChevronRight size={18} />
              </motion.button>
            </div>
          </motion.div>

          {/* Days of Week Bar */}
          <div className="grid grid-cols-7 gap-1 text-center font-semibold text-xs text-white/60 py-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, idx) => (
              <div
                key={day}
                className={idx === 0 || idx === 6 ? "text-purple-300/60" : ""}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Month Grid */}
          <div className="grid grid-cols-7 gap-2">
            {monthDays.map((day) => {
              const formattedKey = format(day, "yyyy-MM-dd");
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isTodayCell = isToday(day);
              const isSelectedCell = selectedDate && isSameDay(day, selectedDate);
              const isWeekendCell = isWeekend(day);
              const holidayObj = holidayService.isHolidayDate(day, holidays);
              const record = attendanceData[formattedKey];
              const hasAttendance =
                record && Array.isArray(record.records) && record.records.length > 0;

              // Calculate day stats if present
              let dayPresentPct = 0;
              if (hasAttendance) {
                const presentCount = record.records.filter(
                  (r: any) => r.status === "present" || r.status === "onduty"
                ).length;
                dayPresentPct = Math.round(
                  (presentCount / record.records.length) * 100
                );
              }

              return (
                <motion.button
                  key={formattedKey}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleSelectDate(day)}
                  className={`relative aspect-square p-1.5 rounded-2xl flex flex-col items-center justify-between transition-all border ${
                    !isCurrentMonth
                      ? "opacity-25 glass border-transparent"
                      : isSelectedCell
                      ? "bg-gradient-to-b from-purple-600/40 to-indigo-600/40 border-purple-400/80 shadow-lg shadow-purple-500/20 ring-2 ring-purple-400"
                      : isTodayCell
                      ? "glass border-purple-400/60 bg-purple-900/30"
                      : isWeekendCell
                      ? "glass border-white/5 bg-white/[0.02]"
                      : "glass border-white/10 hover:bg-white/10"
                  }`}
                >
                  {/* Top Bar: Date number + Today badge */}
                  <div className="w-full flex items-center justify-between px-1">
                    <span
                      className={`text-xs font-bold ${
                        isTodayCell
                          ? "text-purple-300 underline underline-offset-2"
                          : isSelectedCell
                          ? "text-white"
                          : isCurrentMonth
                          ? "text-white/90"
                          : "text-white/40"
                      }`}
                    >
                      {format(day, "d")}
                    </span>

                    {isTodayCell && (
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                    )}
                    {holidayObj && !isTodayCell && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: holidayObj.color || "#ec4899" }}
                        title={`Holiday: ${holidayObj.name}`}
                      />
                    )}
                  </div>

                  {/* Attendance or Holiday Dot Indicator */}
                  <div className="my-auto flex items-center justify-center">
                    {holidayObj ? (
                      <span className="text-xs" title={`Holiday: ${holidayObj.name}`}>
                        🏖️
                      </span>
                    ) : hasAttendance ? (
                      <div
                        className={`w-2.5 h-2.5 rounded-full shadow-sm transition-all ${
                          dayPresentPct >= 75
                            ? "bg-emerald-400 shadow-emerald-500/50 ring-2 ring-emerald-400/30"
                            : "bg-amber-400 shadow-amber-500/50 ring-2 ring-amber-400/30"
                        }`}
                        title={`Attendance Marked (${dayPresentPct}% Present)`}
                      />
                    ) : (
                      <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
                    )}
                  </div>

                  {/* Bottom indicator text */}
                  {hasAttendance && (
                    <span className="text-[9px] font-medium text-emerald-300/80 scale-90">
                      {dayPresentPct}%
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="glass p-3 rounded-xl flex items-center justify-around text-[11px] text-white/70">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm" />
              <span>Marked (≥75%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm" />
              <span>Marked (&lt;75%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
              <span>Not Marked</span>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Day Detail Panel (5 cols on LG) */}
        <AnimatePresence mode="wait">
          {selectedDate && showDetailPanel && (
            <motion.div
              key={dateKey}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-5 space-y-4"
            >
              <div className="glass-strong rounded-2xl p-5 border border-white/15 space-y-5">
                {/* Header for Detail Panel */}
                <div className="flex items-start justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {format(selectedDate, "EEEE, MMMM d, yyyy")}
                    </h3>
                    <p className="text-white/50 text-xs">
                      {isToday(selectedDate)
                        ? "Today's Attendance Overview"
                        : "Historical Attendance Record"}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDetailPanel(false)}
                    className="glass p-1.5 rounded-lg text-white/50 hover:text-white lg:hidden"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* CONDITION 1: Attendance DATA EXISTS */}
                {dayStats ? (
                  <div className="space-y-4">
                    {/* Period / Subject info badge if present */}
                    {(dayStats.subject || dayStats.period || dayStats.savedAt) && (
                      <div className="glass p-3 rounded-xl flex items-center gap-2 text-xs text-purple-200">
                        <BookOpen size={15} className="text-purple-400 shrink-0" />
                        <div className="min-w-0 flex-1">
                          {dayStats.subject && (
                            <span className="font-semibold block truncate">
                              {dayStats.subject}
                            </span>
                          )}
                          <div className="text-[11px] text-white/60 flex items-center gap-3 mt-0.5">
                            {dayStats.period && <span>Hour/Period: {dayStats.period}</span>}
                            {dayStats.savedAt && (
                              <span className="flex items-center gap-1">
                                <Clock size={10} /> {dayStats.savedAt}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Summary Metric Cards */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="glass p-3 rounded-xl text-center border-l-2 border-emerald-400">
                        <p className="text-[11px] text-white/60 font-medium">Present</p>
                        <p className="text-xl font-bold text-emerald-400 mt-0.5">
                          {dayStats.present}
                        </p>
                        <p className="text-[10px] text-emerald-300/80">
                          {dayStats.presentPct}%
                        </p>
                      </div>

                      <div className="glass p-3 rounded-xl text-center border-l-2 border-rose-400">
                        <p className="text-[11px] text-white/60 font-medium">Absent</p>
                        <p className="text-xl font-bold text-rose-400 mt-0.5">
                          {dayStats.absent}
                        </p>
                        <p className="text-[10px] text-rose-300/80">
                          {dayStats.absentPct}%
                        </p>
                      </div>

                      <div className="glass p-3 rounded-xl text-center border-l-2 border-purple-400">
                        <p className="text-[11px] text-white/60 font-medium">On Duty</p>
                        <p className="text-xl font-bold text-purple-300 mt-0.5">
                          {dayStats.onduty}
                        </p>
                        <p className="text-[10px] text-purple-200/80">
                          {dayStats.ondutyPct}%
                        </p>
                      </div>
                    </div>

                    {/* Export Actions for Selected Day */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={handleExportSelectedDateCSV}
                        className="flex-1 py-2 px-3 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                      >
                        <FileSpreadsheet size={15} /> Export CSV
                      </button>
                      <button
                        onClick={handleExportSelectedDatePDF}
                        className="flex-1 py-2 px-3 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                      >
                        <FileText size={15} /> Export PDF
                      </button>
                    </div>

                    {/* Filter Tabs & Search Bar */}
                    <div className="space-y-2">
                      <div className="flex gap-1 overflow-x-auto pb-1">
                        {(
                          [
                            { id: "all", label: `All (${dayStats.total})` },
                            { id: "present", label: `Present (${dayStats.present})` },
                            { id: "absent", label: `Absent (${dayStats.absent})` },
                            { id: "onduty", label: `OD (${dayStats.onduty})` },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setStatusFilter(tab.id);
                              sounds.playClick();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                              statusFilter === tab.id
                                ? "bg-purple-500 text-white font-semibold shadow-sm"
                                : "glass text-white/70 hover:text-white"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative">
                        <Search
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
                        />
                        <input
                          type="text"
                          placeholder="Search student or roll no..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full glass text-xs text-white placeholder-white/40 pl-8 pr-3 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-400"
                        />
                      </div>
                    </div>

                    {/* Scrollable Student List */}
                    <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                      {filteredStudents.length > 0 ? (
                        filteredStudents.map((st: any) => (
                          <div
                            key={st.id}
                            className="glass p-2.5 rounded-xl flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-purple-600/30 border border-purple-400/30 flex items-center justify-center font-bold text-purple-200 shrink-0 text-[11px]">
                                {st.name.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate">
                                  {st.name}
                                </p>
                                <p className="text-[10px] text-white/50">
                                  {st.rollNo}
                                </p>
                              </div>
                            </div>

                            {/* Status Pill */}
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                                st.status === "present"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                  : st.status === "absent"
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                  : st.status === "onduty"
                                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                  : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                              }`}
                            >
                              {st.status.toUpperCase()}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-xs text-white/40 py-6">
                          No students found matching filters.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (() => {
                  const selectedHoliday = selectedDate ? holidayService.isHolidayDate(selectedDate, holidays) : null;
                  if (selectedHoliday) {
                    return (
                      <div className="py-8 text-center space-y-3 bg-gradient-to-b from-pink-500/15 via-purple-500/10 to-transparent p-4 rounded-2xl border border-pink-500/30">
                        <div className="w-14 h-14 mx-auto rounded-2xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center text-3xl text-pink-300">
                          🏖️
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-pink-300 bg-pink-500/25 px-2.5 py-0.5 rounded-full border border-pink-500/30">
                            {selectedHoliday.state === "TN" ? "Tamil Nadu State Holiday" : selectedHoliday.type === "WEEKLY_OFF" ? "Weekly Sunday Off" : "National Public Holiday"}
                          </span>
                          <h4 className="text-lg font-bold text-white mt-2">
                            {selectedHoliday.name}
                          </h4>
                          <p className="text-xs text-white/70 max-w-xs mx-auto mt-1">
                            {selectedHoliday.note || "No classes scheduled for this official holiday."}
                          </p>
                        </div>
                        <div className="pt-2 text-[11px] text-amber-300 font-medium">
                          Note: Excluded from working days & attendance calculations.
                        </div>
                      </div>
                    );
                  }

                  return (
                    /* CONDITION 2: NO ATTENDANCE RECORDED (EMPTY STATE) */
                    <div className="py-10 text-center space-y-4">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-500/10 border border-purple-400/20 flex items-center justify-center text-purple-300">
                        <AnimatedIcon icon={CalendarOff} size={28} anim="pulse" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-white">
                          Attendance Not Marked
                        </h4>
                        <p className="text-xs text-white/60 max-w-xs mx-auto mt-1">
                          No attendance records were taken for{" "}
                          <span className="text-purple-300 font-medium">
                            {format(selectedDate, "MMM d, yyyy")}
                          </span>
                          .
                        </p>
                      </div>

                      {/* Direct link to mark attendance if past or today */}
                      {selectedDate <= new Date() && (
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => navigate("/app/mark")}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-purple-500/20 transition-all inline-flex items-center gap-1.5 mt-2"
                        >
                          <CircleCheck size={14} />
                          Mark Attendance Now
                        </motion.button>
                      )}
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
