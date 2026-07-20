import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { TrendingUp, TrendingDown, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { storage } from "../utils/storage";
import { effectiveAnimLevel } from "../utils/animationMode";

interface MonthData {
  key: string;        // "YYYY-MM"
  label: string;      // "Jan 2025"
  shortLabel: string; // "Jan"
  pct: number;        // 0–100
  days: number;       // tracked days
  isCurrent: boolean;
}

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTH_FULL = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function buildMonthData(students: any[], attendance: Record<string, any>): MonthData[] {
  const monthMap: Record<string, { sum: number; days: number }> = {};
  const totalStudents = students.length;

  Object.entries(attendance).forEach(([dateStr, data]) => {
    const [y, m] = dateStr.split("-");
    const key = `${y}-${m}`;
    const records: any[] = Array.isArray(data?.records) ? data.records : [];
    if (records.length === 0) return;
    const p = records.filter((r: any) => r.status === "present" || r.status === "onduty").length;
    const pct = totalStudents > 0 ? (p / totalStudents) * 100 : 0;
    if (!monthMap[key]) monthMap[key] = { sum: 0, days: 0 };
    monthMap[key].sum += pct;
    monthMap[key].days += 1;
  });

  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  return Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, { sum, days }]) => {
      const [y, m] = key.split("-");
      const mIdx = parseInt(m, 10) - 1;
      return {
        key,
        label: `${MONTH_FULL[mIdx]} ${y}`,
        shortLabel: MONTH_NAMES[mIdx],
        pct: Math.round(sum / days),
        days,
        isCurrent: key === currentKey,
      };
    });
}

function pctColor(pct: number): string {
  if (pct >= 85) return "#4ade80";
  if (pct >= 75) return "#facc15";
  if (pct >= 60) return "#fb923c";
  return "#f87171";
}

function pctBg(pct: number): string {
  if (pct >= 85) return "rgba(74,222,128,0.15)";
  if (pct >= 75) return "rgba(250,204,21,0.15)";
  if (pct >= 60) return "rgba(251,146,60,0.15)";
  return "rgba(248,113,113,0.15)";
}

interface TooltipData {
  month: MonthData;
  x: number;
  y: number;
}

export function MonthlyAttendanceTimeline() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const level = effectiveAnimLevel();

  const students = storage.getStudents();
  const attendance = storage.getAttendance();

  const months = useMemo(() => buildMonthData(students, attendance), []);

  // Auto-scroll to current month on mount
  useEffect(() => {
    const currentIdx = months.findIndex(m => m.isCurrent);
    if (currentIdx === -1 || !scrollRef.current) return;
    setTimeout(() => {
      const nodeWidth = 80;
      const offset = currentIdx * nodeWidth - scrollRef.current!.clientWidth / 2 + nodeWidth / 2;
      scrollRef.current!.scrollTo({ left: Math.max(0, offset), behavior: "smooth" });
    }, 500);
  }, [months]);

  const scrollBy = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  };

  if (months.length === 0) {
    return (
      <div className="glass-strong rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Calendar size={18} className="text-purple-400" />
          <h3 className="text-white font-semibold">Monthly Timeline</h3>
        </div>
        <p className="text-white/30 text-sm text-center py-6">No attendance data recorded yet.</p>
      </div>
    );
  }

  const avgPct = Math.round(months.reduce((s, m) => s + m.pct, 0) / months.length);
  const best = months.reduce((a, b) => a.pct > b.pct ? a : b);
  const worst = months.reduce((a, b) => a.pct < b.pct ? a : b);

  return (
    <div className="glass-strong rounded-2xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-purple-400" />
          <h3 className="text-white font-semibold">Monthly Timeline</h3>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => scrollBy(-1)} className="glass p-1.5 rounded-lg text-white/60 hover:text-white/90 transition-all">
            <ChevronLeft size={14} />
          </button>
          <button onClick={() => scrollBy(1)} className="glass p-1.5 rounded-lg text-white/60 hover:text-white/90 transition-all">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        {[
          { label: "Overall Avg", value: `${avgPct}%`, color: pctColor(avgPct) },
          { label: `Best (${best.shortLabel})`, value: `${best.pct}%`, color: "#4ade80", Icon: TrendingUp },
          { label: `Lowest (${worst.shortLabel})`, value: `${worst.pct}%`, color: "#f87171", Icon: TrendingDown },
        ].map(s => (
          <div key={s.label} className="glass rounded-xl p-3 text-center">
            <p className="text-[10px] text-white/40 mb-1">{s.label}</p>
            <p className="font-bold" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Timeline scroll area */}
      <div className="relative">
        {/* Connecting progress line */}
        <div className="absolute top-[42px] left-8 right-8 h-0.5 bg-white/10 z-0" />

        <div
          ref={scrollRef}
          className="overflow-x-auto scrollbar-none pb-2"
          style={{ scrollbarWidth: "none" }}
          onMouseLeave={() => setTooltip(null)}
        >
          <div className="flex gap-4 min-w-max px-4">
            {months.map((month, i) => {
              const color = pctColor(month.pct);
              const isActive = tooltip?.month.key === month.key;

              return (
                <motion.div
                  key={month.key}
                  className="flex flex-col items-center cursor-pointer select-none"
                  style={{ minWidth: 68 }}
                  onMouseEnter={(e) => {
                    const rect = (e.target as HTMLElement).closest(".monthly-node")?.getBoundingClientRect();
                    setTooltip({ month, x: i, y: 0 });
                  }}
                  onClick={() => setTooltip(isActive ? null : { month, x: i, y: 0 })}
                >
                  {/* Percentage label above */}
                  <motion.p
                    initial={level !== "off" ? { opacity: 0, y: -8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="text-xs font-bold mb-2"
                    style={{ color }}
                  >
                    {month.pct}%
                  </motion.p>

                  {/* Node */}
                  <div className="monthly-node relative z-10">
                    <motion.div
                      initial={level !== "off" ? { scale: 0 } : false}
                      animate={{ scale: 1 }}
                      transition={{ delay: i * 0.07, type: "spring", stiffness: 300 }}
                      className="w-11 h-11 rounded-full flex items-center justify-center relative"
                      style={{
                        background: pctBg(month.pct),
                        border: `2px solid ${month.isCurrent ? "#a78bfa" : color}`,
                        boxShadow: (isActive || month.isCurrent) && level !== "off"
                          ? `0 0 16px ${color}60`
                          : undefined,
                      }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {month.isCurrent && (
                        <motion.div
                          className="absolute inset-0 rounded-full"
                          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          style={{ border: "2px solid #a78bfa" }}
                        />
                      )}
                      <span className="text-xs font-bold" style={{ color }}>
                        {month.shortLabel}
                      </span>
                    </motion.div>
                  </div>

                  {/* Mini progress bar below node */}
                  <div className="mt-2 w-11 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${month.pct}%` }}
                      transition={{ duration: 0.8, delay: i * 0.08 }}
                    />
                  </div>

                  {/* Year label */}
                  <p className="text-white/30 text-[9px] mt-1">{month.key.slice(0, 4)}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tooltip / Detail popup */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-4 p-4 rounded-xl"
            style={{
              background: pctBg(tooltip.month.pct),
              border: `1px solid ${pctColor(tooltip.month.pct)}30`,
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-semibold">{tooltip.month.label}</p>
                <p className="text-white/50 text-xs">{tooltip.month.days} day{tooltip.month.days !== 1 ? "s" : ""} tracked</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-xl" style={{ color: pctColor(tooltip.month.pct) }}>
                  {tooltip.month.pct}%
                </p>
                <p className="text-white/40 text-xs">avg attendance</p>
              </div>
            </div>
            <div className="mt-3 h-2 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: pctColor(tooltip.month.pct) }}
                initial={{ width: 0 }}
                animate={{ width: `${tooltip.month.pct}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
            {tooltip.month.isCurrent && (
              <p className="text-purple-300 text-xs mt-2">📅 Current month</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
