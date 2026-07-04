/**
 * PremiumToggle — animated ON/OFF switch with spring physics.
 * Drop-in replacement for all existing toggles in the app.
 *
 * Props mirror a basic checkbox:
 *   checked   — current state
 *   onChange  — called with new boolean
 *   label     — optional right-side label
 *   disabled
 *   size      — "sm" | "md" | "lg" (default "md")
 */

import { motion } from "motion/react";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

type Size = "sm" | "md" | "lg";

const DIMS: Record<Size, { w: number; h: number; knob: number; travel: number; fontSize: number }> = {
  sm: { w: 44,  h: 24, knob: 18, travel: 20, fontSize: 8  },
  md: { w: 56,  h: 30, knob: 22, travel: 26, fontSize: 9  },
  lg: { w: 68,  h: 36, knob: 28, travel: 32, fontSize: 10 },
};

interface PremiumToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  sublabel?: string;
  disabled?: boolean;
  size?: Size;
  className?: string;
  id?: string;
}

export function PremiumToggle({
  checked,
  onChange,
  label,
  sublabel,
  disabled = false,
  size = "md",
  className = "",
  id,
}: PremiumToggleProps) {
  const d = DIMS[size];

  const handle = () => {
    if (disabled) return;
    sounds.playToggle();
    haptics.light();
    onChange(!checked);
  };

  return (
    <div
      className={`flex items-center gap-3 ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"} ${className}`}
      onClick={disabled ? undefined : handle}
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled}
      id={id}
    >
      {/* Track — background animated via CSS transition (Motion can't animate gradients) */}
      <div
        className="relative flex-shrink-0 rounded-full overflow-hidden"
        style={{
          width: d.w,
          height: d.h,
          background: checked
            ? "linear-gradient(135deg,#a78bfa,#f472b6)"
            : "rgba(255,255,255,0.12)",
          boxShadow: checked ? "0 0 16px rgba(167,139,250,0.45)" : "none",
          transition: "background 0.25s ease, box-shadow 0.25s ease",
        }}
      >
        {/* ON label */}
        <motion.span
          className="absolute left-2 font-bold text-white pointer-events-none"
          style={{ fontSize: d.fontSize, top: "50%", transform: "translateY(-50%)" }}
          animate={{ opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.15 }}
        >
          ON
        </motion.span>

        {/* OFF label */}
        <motion.span
          className="absolute right-2 font-bold text-white/60 pointer-events-none"
          style={{ fontSize: d.fontSize, top: "50%", transform: "translateY(-50%)" }}
          animate={{ opacity: checked ? 0 : 1 }}
          transition={{ duration: 0.15 }}
        >
          OFF
        </motion.span>

        {/* Knob */}
        <motion.div
          className="absolute rounded-full bg-white shadow-lg"
          style={{
            width: d.knob,
            height: d.knob,
            top: (d.h - d.knob) / 2,
            left: (d.h - d.knob) / 2,
          }}
          animate={{ x: checked ? d.travel : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      </div>

      {/* Text */}
      {(label || sublabel) && (
        <div className="min-w-0">
          {label && <p className="text-white text-sm font-medium leading-tight">{label}</p>}
          {sublabel && <p className="text-white/50 text-xs mt-0.5 leading-tight">{sublabel}</p>}
        </div>
      )}
    </div>
  );
}
