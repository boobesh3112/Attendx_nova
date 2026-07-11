import { useEffect, useRef, useState, memo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Trophy } from "lucide-react";
import { type BadgeInfo, type StudentBadgeEntry, isBadgeNew, markBadgeSeen } from "../utils/badge";
import { effectiveAnimLevel } from "../utils/animationMode";

// ─── Inline badge chip ──────────────────────────────────────────────────────

interface AttendanceBadgeProps {
  studentId: string;
  badge: BadgeInfo;
  size?: "sm" | "md" | "lg";
}

export const AttendanceBadge = memo(function AttendanceBadge({ studentId, badge, size = "md" }: AttendanceBadgeProps) {
  const level = effectiveAnimLevel();
  const [showUnlock, setShowUnlock] = useState(false);
  const seen = useRef(false);

  useEffect(() => {
    if (seen.current) return;
    seen.current = true;
    if (isBadgeNew(studentId, badge.tier)) {
      setShowUnlock(true);
      markBadgeSeen(studentId, badge.tier);
      setTimeout(() => setShowUnlock(false), 2000);
    }
  }, [studentId, badge.tier]);

  const sizeClasses = {
    sm: "text-xs px-1.5 py-0.5 gap-1",
    md: "text-xs px-2 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  }[size];

  const emojiSize = { sm: "text-xs", md: "text-sm", lg: "text-base" }[size];

  return (
    <motion.div
      animate={showUnlock && level !== "off"
        ? { scale: [1, 1.4, 0.9, 1.15, 1], rotate: [0, -8, 8, -4, 0] }
        : {}}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`inline-flex items-center rounded-full font-semibold ${sizeClasses}`}
      style={{
        background: `${badge.color}20`,
        color: badge.color,
        border: `1px solid ${badge.color}50`,
        boxShadow: showUnlock && level !== "off" ? `0 0 20px ${badge.glow}` : undefined,
      }}
    >
      <span className={emojiSize}>{badge.emoji}</span>
      {size !== "sm" && <span>{badge.label}</span>}
    </motion.div>
  );
});

// ─── Leaderboard card ───────────────────────────────────────────────────────

interface BadgeCardProps {
  entry: StudentBadgeEntry;
  rank: number;
  isTop?: boolean;
}

export const BadgeCard = memo(function BadgeCard({ entry, rank, isTop }: BadgeCardProps) {
  const level = effectiveAnimLevel();
  const { student, pct, badge } = entry;
  const initial = student.name?.charAt(0)?.toUpperCase() ?? "?";

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.05 }}
      className="flex items-center gap-3 p-3 rounded-xl relative overflow-hidden"
      style={{
        background: isTop
          ? `linear-gradient(135deg, ${badge?.color ?? "#fbbf24"}18, ${badge?.color ?? "#fbbf24"}08)`
          : "rgba(255,255,255,0.05)",
        border: isTop ? `1px solid ${badge?.color ?? "#fbbf24"}30` : "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Shimmer for top rank */}
      {isTop && level === "high" && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ x: ["-100%", "200%"] }}
          transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
          style={{
            background: `linear-gradient(90deg, transparent, ${badge?.color ?? "#fbbf24"}20, transparent)`,
          }}
        />
      )}

      {/* Rank */}
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
        style={{
          background: rank === 1 ? "#fbbf2430" : rank === 2 ? "#94a3b830" : rank === 3 ? "#cd7f3230" : "rgba(255,255,255,0.08)",
          color: rank === 1 ? "#fbbf24" : rank === 2 ? "#94a3b8" : rank === 3 ? "#cd7f32" : "rgba(255,255,255,0.5)",
        }}>
        {rank === 1 ? "🏆" : rank}
      </div>

      {/* Avatar */}
      <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 relative"
        style={{
          background: `linear-gradient(135deg, ${badge?.color ?? "#fbbf24"}60, ${badge?.color ?? "#fbbf24"}30)`,
          color: badge?.color ?? "#fbbf24",
          boxShadow: level !== "off" ? `0 0 10px ${badge?.glow ?? "transparent"}` : undefined,
        }}>
        {initial}
        {/* Badge emoji overlay */}
        {badge && (
          <span className="absolute -bottom-0.5 -right-0.5 text-[10px] leading-none">{badge.emoji}</span>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium truncate">{student.name}</p>
        {student.rollNo && <p className="text-white/40 text-xs">{student.rollNo}</p>}
      </div>

      {/* Percentage */}
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-bold" style={{ color: badge?.color ?? "#fbbf24" }}>{pct}%</p>
        {badge && <p className="text-white/30 text-[10px]">{badge.label}</p>}
      </div>
    </motion.div>
  );
});

// ─── Section header ─────────────────────────────────────────────────────────

export function BadgeLeaderboardSection({ entries }: { entries: StudentBadgeEntry[] }) {
  const level = effectiveAnimLevel();

  if (entries.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Trophy size={20} className="text-amber-400" />
          <h3 className="text-lg font-semibold text-white">Attendance Champions</h3>
        </div>
        <p className="text-white/40 text-sm text-center py-4">
          Mark attendance for students to see champions here.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass-strong rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <motion.div
            animate={level !== "off" ? { rotate: [0, -10, 10, -5, 0] } : {}}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 4 }}
          >
            <Trophy size={20} className="text-amber-400" />
          </motion.div>
          <h3 className="text-lg font-semibold text-white">Attendance Champions</h3>
        </div>
        <span className="text-amber-400/70 text-xs bg-amber-400/10 px-2 py-0.5 rounded-full">
          {entries.length} champion{entries.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {entries.slice(0, 10).map((entry, i) => (
            <BadgeCard
              key={entry.student.id}
              entry={entry}
              rank={i + 1}
              isTop={i === 0}
            />
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
