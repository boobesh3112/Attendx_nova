/**
 * StorageUsage — Profile section showing localStorage consumption.
 * Displays human-readable sizes for each data category with animated bar.
 */

import { useState, useMemo, memo } from "react";
import { motion } from "motion/react";
import { HardDrive, Trash2, RefreshCw, CheckCircle } from "lucide-react";
import { AnimatedProgressBar } from "./AnimatedProgressBar";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { toast } from "sonner";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function byteSize(str: string): number {
  return new Blob([str]).size;
}

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

const CATEGORIES = [
  { key: "students",         label: "Students",          color: "#a78bfa", keys: ["students"] },
  { key: "attendance",       label: "Attendance",        color: "#38bdf8", keys: ["attendanceRecords"] },
  { key: "timetable",        label: "Timetable",         color: "#f472b6", keys: ["timetableData", "custom_timetable"] },
  { key: "settings",         label: "Settings & Profile",color: "#fbbf24", keys: ["user", "setupData", "animationLevel", "app-theme-mode", "soundsEnabled", "snd_masterVol", "snd_uiVol", "snd_sfxVol", "session", "autoLogoutTimeout", "ai_companion_type", "attendx_faculty", "attendx_favorites"] },
  { key: "cache",            label: "App Cache",         color: "#4ade80", keys: ["wa_credentials", "wa_challenges", "webauthn_credential"] },
];

const MAX_QUOTA_BYTES = 5 * 1024 * 1024; // ~5 MB typical localStorage quota

function measureStorage() {
  const cats = CATEGORIES.map(c => {
    const raw = c.keys.reduce((acc, k) => acc + byteSize(localStorage.getItem(k) ?? ""), 0);
    return { ...c, bytes: raw };
  });
  const total = cats.reduce((s, c) => s + c.bytes, 0);
  return { cats, total };
}

// ─── Component ────────────────────────────────────────────────────────────────

export const StorageUsage = memo(function StorageUsage() {
  const [cleared, setCleared] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [data, setData] = useState(() => measureStorage());

  const usedPct  = Math.min(100, Math.round((data.total / MAX_QUOTA_BYTES) * 100));
  const lastClean = localStorage.getItem("lastCacheClean");

  const healthColor =
    usedPct > 80 ? "text-red-400" :
    usedPct > 50 ? "text-yellow-400" : "text-emerald-400";

  const clearCache = async () => {
    setClearing(true);
    sounds.playClick();
    haptics.medium();
    await new Promise(r => setTimeout(r, 800));

    // Remove only cache keys (not core data)
    const cacheKeys = ["wa_credentials", "wa_challenges", "webauthn_credential",
      "wa_challenges", "lastAIResponse"];
    cacheKeys.forEach(k => { try { localStorage.removeItem(k); } catch {} });
    localStorage.setItem("lastCacheClean", new Date().toISOString());

    setData(measureStorage());
    setClearing(false);
    setCleared(true);
    haptics.success();
    sounds.playSuccess();
    toast.success("App cache cleared!");
    setTimeout(() => setCleared(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Summary ring + total */}
      <div className="flex items-center gap-4">
        {/* Mini ring */}
        <div className="relative flex-shrink-0">
          <svg width={64} height={64} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
            <motion.circle
              cx="12" cy="12" r="9"
              fill="none"
              stroke={usedPct > 80 ? "#f87171" : usedPct > 50 ? "#fbbf24" : "#a78bfa"}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={56.5}
              initial={{ strokeDashoffset: 56.5 }}
              animate={{ strokeDashoffset: 56.5 * (1 - usedPct / 100) }}
              transition={{ duration: 1.1, ease: "easeOut", delay: 0.2 }}
              style={{ transform: "rotate(-90deg)", transformOrigin: "12px 12px" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-[10px] font-bold ${healthColor}`}>{usedPct}%</span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm">{humanSize(data.total)}</p>
          <p className="text-white/45 text-xs">of ~5 MB used</p>
          {lastClean && (
            <p className="text-white/30 text-xs mt-0.5">
              Last cleaned: {new Date(lastClean).toLocaleDateString()}
            </p>
          )}
        </div>
        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={clearCache}
          disabled={clearing || cleared}
          className="flex items-center gap-1.5 px-3 py-2 glass rounded-xl text-xs font-semibold transition-all disabled:opacity-60"
          style={{ color: cleared ? "#4ade80" : "#a78bfa" }}
        >
          {clearing ? (
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>
              <RefreshCw size={12} />
            </motion.div>
          ) : cleared ? (
            <CheckCircle size={12} />
          ) : (
            <Trash2 size={12} />
          )}
          {clearing ? "Clearing…" : cleared ? "Cleared!" : "Clear Cache"}
        </motion.button>
      </div>

      {/* Per-category bars */}
      <div className="space-y-2.5">
        {data.cats.map((c, i) => (
          <div key={c.key}>
            <AnimatedProgressBar
              value={data.total > 0 ? Math.round((c.bytes / MAX_QUOTA_BYTES) * 100) : 0}
              height={6}
              showLabel
              leftLabel={c.label}
              delay={i * 80}
              duration={900}
              gradient={`linear-gradient(90deg,${c.color},${c.color}99)`}
            />
            <p className="text-white/30 text-[10px] text-right -mt-0.5">{humanSize(c.bytes)}</p>
          </div>
        ))}
      </div>
    </div>
  );
});
