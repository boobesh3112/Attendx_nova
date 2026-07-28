/**
 * StorageUsage — real-time localStorage consumption tracker.
 *
 * Fixes the "always shows 0%" bug by:
 *  1. Scanning EVERY key in localStorage (not a hardcoded list)
 *  2. Grouping them by prefix/pattern into categories
 *  3. Measuring actual byte sizes with Blob
 *  4. Re-measuring after "Clear Cache" and on every mount
 */

import { useState, useCallback, useEffect, memo } from "react";
import { motion } from "motion/react";
import { HardDrive, Trash2, RefreshCw, CheckCircle } from "lucide-react";
import { AnimatedProgressBar } from "./AnimatedProgressBar";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { toast } from "sonner";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function byteSize(str: string | null): number {
  if (!str) return 0;
  try { return new Blob([str]).size; }
  catch { return str.length * 2; } // UTF-16 fallback
}

function humanSize(bytes: number): string {
  if (bytes < 1024)       return `${bytes} B`;
  if (bytes < 1024 ** 2)  return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3)  return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

// Patterns for categorising keys
const PATTERNS: Array<{ label: string; color: string; match: (k: string) => boolean }> = [
  { label: "Students",           color: "#a78bfa", match: k => k === "students" || k.startsWith("student_") },
  { label: "Attendance",         color: "#38bdf8", match: k => k === "attendanceRecords" || k.startsWith("attendance_") || k.startsWith("att_") },
  { label: "Faculty",            color: "#f472b6", match: k => k === "attendx_faculty" || k.startsWith("faculty_") },
  { label: "Timetable",          color: "#fb923c", match: k => k.includes("timetable") || k.includes("timetableData") || k === "custom_timetable" },
  { label: "Profile & Settings", color: "#fbbf24", match: k => ["user","setupData","animationLevel","app-theme-mode","soundsEnabled","snd_masterVol","snd_uiVol","snd_sfxVol","session","autoLogoutTimeout","ai_companion_type","attendx_favorites","notifications_enabled","fcm_token","pinSkippedOnSetup","userPin","rememberMe"].includes(k) },
  { label: "App Cache",          color: "#4ade80", match: k => k.startsWith("wa_") || k === "webauthn_credential" || k.startsWith("lastCache") || k.startsWith("cache_") },
];

interface Category { label: string; color: string; bytes: number; }

function measureAllStorage(): { categories: Category[]; total: number; quota: number } {
  const quota = 5 * 1024 * 1024; // 5 MB conservative estimate
  const bins: Record<string, number> = {};
  PATTERNS.forEach(p => { bins[p.label] = 0; });
  bins["Other"] = 0;

  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    const val = localStorage.getItem(key);
    const size = byteSize(key) + byteSize(val);
    total += size;

    const cat = PATTERNS.find(p => p.match(key));
    if (cat) bins[cat.label] = (bins[cat.label] ?? 0) + size;
    else     bins["Other"]   = (bins["Other"]   ?? 0) + size;
  }

  const categories: Category[] = [
    ...PATTERNS.map(p => ({ label: p.label, color: p.color, bytes: bins[p.label] ?? 0 })),
    { label: "Other", color: "#94a3b8", bytes: bins["Other"] ?? 0 },
  ].filter(c => c.bytes > 0);

  return { categories, total, quota };
}

// ─── Component ────────────────────────────────────────────────────────────────

export const StorageUsage = memo(function StorageUsage() {
  const [data, setData]       = useState(() => measureAllStorage());
  const [clearing, setClearing] = useState(false);
  const [cleared,  setCleared]  = useState(false);

  // Re-measure whenever component mounts (e.g. after page nav)
  useEffect(() => { setData(measureAllStorage()); }, []);

  const refresh = useCallback(() => setData(measureAllStorage()), []);

  const usedPct = Math.min(100, Math.round((data.total / data.quota) * 100));
  const lastClean = localStorage.getItem("lastCacheClean");

  const ringColor =
    usedPct > 80 ? "#f87171" :
    usedPct > 50 ? "#fbbf24" : "#a78bfa";

  const clearCache = async () => {
    setClearing(true);
    sounds.playClick();
    haptics.medium();
    await new Promise(r => setTimeout(r, 700));

    // Remove non-critical cache keys
    const cachePatterns = ["wa_", "cache_", "lastAIResponse", "webauthn_credential"];
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (cachePatterns.some(p => k.startsWith(p))) toRemove.push(k);
    }
    toRemove.forEach(k => localStorage.removeItem(k));
    localStorage.setItem("lastCacheClean", new Date().toISOString());

    setData(measureAllStorage());
    setClearing(false);
    setCleared(true);
    haptics.success();
    sounds.playSuccess();
    toast.success("App cache cleared!");
    setTimeout(() => setCleared(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Summary row */}
      <div className="flex items-center gap-4">
        {/* Animated ring */}
        <div className="relative flex-shrink-0" style={{ width: 64, height: 64 }}>
          <svg width={64} height={64} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
            <motion.circle
              cx="12" cy="12" r="9"
              fill="none"
              stroke={ringColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={56.55}
              initial={{ strokeDashoffset: 56.55 }}
              animate={{ strokeDashoffset: 56.55 * (1 - usedPct / 100) }}
              transition={{ duration: 1.1, ease: "easeOut", delay: 0.15 }}
              style={{ transform: "rotate(-90deg)", transformOrigin: "12px 12px" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-bold leading-none" style={{ fontSize: 10, color: ringColor }}>{usedPct}%</span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm">{humanSize(data.total)}</p>
          <p className="text-white/45 text-xs">of ~{humanSize(data.quota)} used</p>
          {lastClean && (
            <p className="text-white/28 text-[10px] mt-0.5">
              Cleaned: {new Date(lastClean).toLocaleDateString()}
            </p>
          )}
        </div>

        {/* Refresh + clear */}
        <div className="flex items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={refresh}
            className="p-1.5 glass rounded-lg text-white/40 hover:text-white/70 transition-colors"
            title="Refresh usage"
          >
            <RefreshCw size={12} />
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={clearCache}
            disabled={clearing || cleared}
            className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-xl text-xs font-semibold transition-all disabled:opacity-60"
            style={{ color: cleared ? "#4ade80" : "#a78bfa" }}
          >
            {clearing ? (
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>
                <RefreshCw size={11} />
              </motion.div>
            ) : cleared ? (
              <CheckCircle size={11} />
            ) : (
              <Trash2 size={11} />
            )}
            {clearing ? "…" : cleared ? "Done!" : "Clear"}
          </motion.button>
        </div>
      </div>

      {/* Per-category bars */}
      {data.total > 0 ? (
        <div className="space-y-2">
          {data.categories.map((c, i) => (
            <div key={c.label}>
              <AnimatedProgressBar
                value={Math.round((c.bytes / data.quota) * 100)}
                height={5}
                showLabel
                leftLabel={c.label}
                delay={i * 70}
                duration={900}
                gradient={`linear-gradient(90deg,${c.color},${c.color}88)`}
              />
              <p className="text-white/28 text-[9px] text-right -mt-0.5">{humanSize(c.bytes)}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-white/35 text-xs text-center py-2">No data stored yet</p>
      )}
    </div>
  );
});
