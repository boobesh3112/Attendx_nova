/**
 * StreakTracker — attendance streak display for the Dashboard.
 *
 * Calculates the current and longest streaks from localStorage attendance data.
 * Shows a 7-day mini calendar, flame icon, milestone badges, and count-up animation.
 */

import { useMemo, useRef, useEffect, useState, memo } from "react";
import { motion } from "motion/react";
import { Flame, Trophy, Calendar } from "lucide-react";
import { storage } from "../utils/storage";
import { format, subDays, startOfDay } from "date-fns";
import { effectiveAnimLevel } from "../utils/animationMode";

// ─── Streak calculation ───────────────────────────────────────────────────────

function calcStreak(attendanceData: Record<string, any>, totalStudents: number) {
  const today = startOfDay(new Date());

  let current = 0;
  let longest = 0;
  let run     = 0;

  // Walk backwards from today (max 90 days)
  for (let i = 0; i < 90; i++) {
    const d   = format(subDays(today, i), "yyyy-MM-dd");
    const day = attendanceData[d];
    const recs = Array.isArray(day?.records) ? day.records : [];
    if (!recs.length) break; // gap → end of current streak
    const pct = totalStudents > 0
      ? (recs.filter((r: any) => r.status === "present" || r.status === "onduty").length / totalStudents) * 100
      : 0;
    if (pct >= 75) { run++; }
    else break;
  }
  current = run;

  // Find longest ever
  let tempRun = 0;
  const allKeys = Object.keys(attendanceData).sort();
  for (const k of allKeys) {
    const day = attendanceData[k];
    const recs = Array.isArray(day?.records) ? day.records : [];
    if (!recs.length) { longest = Math.max(longest, tempRun); tempRun = 0; continue; }
    const pct = totalStudents > 0
      ? (recs.filter((r: any) => r.status === "present" || r.status === "onduty").length / totalStudents) * 100
      : 0;
    if (pct >= 75) tempRun++;
    else { longest = Math.max(longest, tempRun); tempRun = 0; }
  }
  longest = Math.max(longest, tempRun, current);

  // 7-day mini calendar
  const week = Array.from({ length: 7 }, (_, i) => {
    const d   = format(subDays(today, 6 - i), "yyyy-MM-dd");
    const day = attendanceData[d];
    const label = format(subDays(today, 6 - i), "EEE")[0];
    const recs = Array.isArray(day?.records) ? day.records : [];
    if (!recs.length) return { label, status: "none" as const };
    const pct = totalStudents > 0
      ? (recs.filter((r: any) => r.status === "present" || r.status === "onduty").length / totalStudents) * 100
      : 0;
    return { label, status: pct >= 75 ? "good" as const : "poor" as const };
  });

  return { current, longest, week };
}

// ─── Count-up ─────────────────────────────────────────────────────────────────

function useCount(target: number, go: boolean) {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  const t0  = useRef<number | null>(null);
  useEffect(() => {
    if (!go) return;
    t0.current = null;
    const tick = (now: number) => {
      if (t0.current === null) t0.current = now;
      const p = Math.min((now - t0.current) / 800, 1);
      setV(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [go, target]);
  return v;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const StreakTracker = memo(function StreakTracker() {
  const level = effectiveAnimLevel();
  const ref   = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);

  const attendanceData = storage.getAttendance();
  const students       = storage.getStudents();
  const { current, longest, week } = useMemo(
    () => calcStreak(attendanceData, students.length),
    [attendanceData, students.length]
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setStarted(true); obs.disconnect(); } },
      { threshold: 0.3 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const displayCurrent = useCount(current, started && level !== "off");
  const displayLongest  = useCount(longest,  started && level !== "off");

  const MILESTONES = [3, 7, 14, 30, 60];
  const nextMilestone = MILESTONES.find(m => m > current) ?? MILESTONES[MILESTONES.length - 1];
  const milestoneProgress = Math.min(current / nextMilestone, 1);

  if (students.length === 0) return null;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass-strong rounded-2xl p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <motion.div
            animate={current > 0 && level !== "off"
              ? { scale: [1, 1.15, 1], rotate: [-5, 5, -5, 0] }
              : {}}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <Flame size={22} className={current > 0 ? "text-orange-400" : "text-white/30"} />
          </motion.div>
          <h3 className="text-white font-semibold text-base">Attendance Streak</h3>
        </div>
        <Trophy size={16} className="text-amber-400/70" />
      </div>

      {/* Streak numbers */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <motion.div
          className="glass rounded-xl p-3 text-center"
          animate={started && current > 0 && level !== "off"
            ? { boxShadow: ["0 0 0 rgba(251,146,60,0)", "0 0 16px rgba(251,146,60,0.4)", "0 0 0 rgba(251,146,60,0)"] }
            : {}}
          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
        >
          <p className="text-orange-400 text-2xl font-bold tabular-nums">{displayCurrent}</p>
          <p className="text-white/50 text-xs mt-0.5">Current</p>
        </motion.div>
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-amber-400 text-2xl font-bold tabular-nums">{displayLongest}</p>
          <p className="text-white/50 text-xs mt-0.5">Best</p>
        </div>
      </div>

      {/* Weekly mini-calendar */}
      <div className="flex gap-1.5 mb-4">
        {week.map((d, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={started ? { opacity: 1, scale: 1 } : {}}
            transition={{ delay: 0.3 + i * 0.06, type: "spring", stiffness: 400 }}
            className="flex-1 flex flex-col items-center gap-1"
          >
            <span className="text-white/35 text-[9px] font-medium">{d.label}</span>
            <div
              className={`w-full h-5 rounded-md ${
                d.status === "good" ? "bg-green-500/80" :
                d.status === "poor" ? "bg-red-500/60"  :
                "bg-white/8"
              }`}
              style={{
                boxShadow: d.status === "good" && level !== "off"
                  ? "0 0 6px rgba(74,222,128,0.5)"
                  : "none",
              }}
            />
          </motion.div>
        ))}
      </div>

      {/* Milestone progress */}
      {current < nextMilestone && (
        <div>
          <div className="flex justify-between text-xs text-white/40 mb-1">
            <span>{current} days</span>
            <span>🏅 {nextMilestone} day milestone</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-400"
              initial={{ width: 0 }}
              animate={started ? { width: `${milestoneProgress * 100}%` } : {}}
              transition={{ duration: 0.9, ease: "easeOut", delay: 0.4 }}
            />
          </div>
        </div>
      )}

      {current >= nextMilestone && (
        <motion.div
          initial={{ scale: 0 }}
          animate={started ? { scale: 1 } : {}}
          transition={{ type: "spring", stiffness: 400, damping: 16, delay: 0.5 }}
          className="text-center py-1"
        >
          <span className="text-amber-400 text-sm font-semibold">🏅 {current}-day milestone reached!</span>
        </motion.div>
      )}
    </motion.div>
  );
});
