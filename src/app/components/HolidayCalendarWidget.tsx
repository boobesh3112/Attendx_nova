import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Calendar,
  Sparkles,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Palmtree,
  Building2,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { useHolidays, holidayService, NormalizedHoliday } from "../utils/holidays";
import { YearSelector } from "./YearSelector";
import { AnimatedIcon } from "./AnimatedIcon";
import { sounds } from "../utils/sounds";
import { toast } from "sonner";
import { format, parseISO, differenceInDays } from "date-fns";

export interface HolidayCalendarWidgetProps {
  initialYear?: number;
  onViewAllClick?: () => void;
  className?: string;
  maxUpcoming?: number;
}

export function HolidayCalendarWidget({
  initialYear,
  onViewAllClick,
  className = "",
  maxUpcoming = 4,
}: HolidayCalendarWidgetProps) {
  const currentActualYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(initialYear || currentActualYear);

  // Dynamic hook tied to selectedYear
  const { holidays, loading, lastFetched, status, refreshHolidays } = useHolidays(selectedYear);

  // Upcoming holidays list
  const upcomingHolidays = useMemo(() => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    // Filter out past holidays and weekly Sunday offs for spotlight
    const list = holidays.filter((h) => h.date && h.date >= todayStr && h.type !== "WEEKLY_OFF");
    list.sort((a, b) => a.date.localeCompare(b.date));
    return list.slice(0, maxUpcoming);
  }, [holidays, maxUpcoming]);

  // Next immediate holiday
  const nextHoliday = upcomingHolidays[0] || null;

  return (
    <div className={`glass-card rounded-3xl p-5 border border-white/15 relative overflow-hidden space-y-4 shadow-xl ${className}`}>
      {/* Background Accent Mesh */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-pink-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header with YearSelector and Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
            <Calendar size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <span>Holiday Calendar</span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                IN-TN
              </span>
            </h3>
            <p className="text-white/60 text-xs mt-0.5">
              Official Indian & Tamil Nadu Regional Holidays
            </p>
          </div>
        </div>

        {/* Dynamic Year Selector Integration */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <YearSelector
            selectedYear={selectedYear}
            onYearChange={(y) => {
              setSelectedYear(y);
              sounds.playClick();
              toast.info(`Switched view to Academic Year ${y}`);
            }}
            variant="compact"
          />

          <button
            type="button"
            onClick={() => {
              refreshHolidays();
              sounds.playClick();
              toast.info(`Syncing holiday data for ${selectedYear}...`);
            }}
            disabled={loading}
            className="p-2 glass text-white/80 hover:text-white rounded-xl hover:bg-white/20 transition-all disabled:opacity-50"
            title="Refresh API Data"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-purple-400" : ""} />
          </button>
        </div>
      </div>

      {/* Sync Status Banner */}
      <div className="rounded-xl px-3 py-2 glass border border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] relative z-10">
        <div className="flex items-center gap-2">
          {status === "live" ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live API Synced
            </span>
          ) : status === "cached" ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold">
              <CheckCircle2 size={12} /> Local Cache
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
              <AlertTriangle size={12} /> Offline Cache
            </span>
          )}

          <span className="text-white/50">
            {lastFetched ? `Updated: ${format(parseISO(lastFetched), "MMM d, h:mm a")}` : "Not synced"}
          </span>
        </div>

        <span className="text-purple-200/70 font-mono font-medium">
          Total: <strong className="text-white">{holidays.length}</strong> Offs ({selectedYear})
        </span>
      </div>

      {/* Immediate Next Holiday Spotlight Banner */}
      {nextHoliday && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-3.5 bg-gradient-to-r from-purple-900/40 via-pink-900/30 to-amber-900/20 border border-pink-500/30 relative overflow-hidden flex items-center justify-between gap-3 shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white text-lg shadow-md shadow-pink-500/30 flex-shrink-0">
              🏖️
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-pink-300 bg-pink-500/20 px-2 py-0.2 rounded-full border border-pink-500/30">
                  Next Holiday
                </span>
                <span className="text-white/50 text-[11px] font-mono">
                  {nextHoliday.date}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-0.5">{nextHoliday.name}</h4>
            </div>
          </div>

          <div className="text-right glass px-3 py-1.5 rounded-xl border border-white/10 flex-shrink-0">
            <p className="text-[10px] text-white/50 uppercase font-semibold">Countdown</p>
            <p className="text-xs font-mono font-extrabold text-amber-300">
              {differenceInDays(parseISO(nextHoliday.date), new Date()) <= 0
                ? "Today!"
                : `${differenceInDays(parseISO(nextHoliday.date), new Date())} Days`}
            </p>
          </div>
        </motion.div>
      )}

      {/* List of Upcoming Holidays */}
      <div className="space-y-2 relative z-10">
        <div className="flex items-center justify-between text-xs font-semibold text-white/70 px-1">
          <span>Upcoming Schedule ({selectedYear})</span>
          {onViewAllClick && (
            <button
              type="button"
              onClick={onViewAllClick}
              className="text-pink-300 hover:text-pink-200 flex items-center gap-1 transition-colors text-[11px]"
            >
              <span>View Full Calendar</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-6 text-center space-y-2">
            <RefreshCw size={24} className="animate-spin text-purple-400 mx-auto" />
            <p className="text-xs text-white/60 font-medium">Fetching holidays for {selectedYear}...</p>
          </div>
        ) : upcomingHolidays.length === 0 ? (
          <div className="p-4 rounded-xl glass border border-white/10 text-center">
            <p className="text-xs text-white/60">No upcoming holidays remaining for {selectedYear}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {upcomingHolidays.map((h) => {
              const isTn = h.state === "TN";
              const color = h.color || "#8b5cf6";
              return (
                <div
                  key={h.id}
                  className="rounded-xl p-2.5 glass border border-white/10 hover:border-white/25 transition-all flex items-start justify-between gap-2"
                  style={{ background: `linear-gradient(135deg, ${color}15, transparent)` }}
                >
                  <div className="min-w-0 flex-1">
                    <h5 className="text-xs font-bold text-white truncate">{h.name}</h5>
                    <p className="text-[11px] font-mono text-purple-200/80 mt-0.5">
                      {h.date ? format(parseISO(h.date), "MMM d, EEEE") : ""}
                    </p>
                  </div>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0"
                    style={{ backgroundColor: `${color}30`, color: "#ffffff", border: `1px solid ${color}50` }}
                  >
                    {isTn ? "TN State" : h.isCustom ? "Declared" : "National"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default HolidayCalendarWidget;
