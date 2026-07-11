import { memo } from "react";
import { motion } from "motion/react";
import { CalendarX } from "lucide-react";
import type { Holiday } from "../utils/holidays";
import { effectiveAnimLevel } from "../utils/animationMode";

interface HolidayBannerProps {
  holiday: Holiday;
}

export const HolidayBanner = memo(function HolidayBanner({ holiday }: HolidayBannerProps) {
  const level = effectiveAnimLevel();
  const color = holiday.color ?? "#a78bfa";

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="rounded-2xl p-4 relative overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${color}25, ${color}10)`,
        border: `1px solid ${color}40`,
      }}
    >
      {/* Shimmer */}
      {level === "high" && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ x: ["-100%", "200%"] }}
          transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 2, ease: "easeInOut" }}
          style={{
            background: `linear-gradient(90deg, transparent, ${color}20, transparent)`,
          }}
        />
      )}

      <div className="relative z-10 flex items-center gap-3">
        <motion.div
          animate={level !== "off" ? { scale: [1, 1.12, 1], rotate: [-5, 5, 0] } : {}}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }}
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}30` }}
        >
          <CalendarX size={20} style={{ color }} />
        </motion.div>

        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm">{holiday.name}</p>
          <p className="text-white/60 text-xs">No classes today</p>
          {holiday.note && (
            <p className="text-white/40 text-xs mt-0.5 truncate">{holiday.note}</p>
          )}
        </div>

        <div className="text-2xl flex-shrink-0">🏖️</div>
      </div>
    </motion.div>
  );
});
