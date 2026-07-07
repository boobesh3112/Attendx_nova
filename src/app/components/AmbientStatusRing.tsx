/**
 * AmbientStatusRing — animated ring around the profile avatar.
 *
 * States:
 *  synced    → slow green breathing glow
 *  syncing   → rotating gradient ring
 *  processing → blue pulse
 *  warning   → amber pulse
 *  offline   → soft red breathing
 */

import { motion } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

type RingStatus = "synced" | "syncing" | "processing" | "warning" | "offline";

interface AmbientStatusRingProps {
  status: RingStatus;
  size: number;           // diameter of the child element in px
  thickness?: number;     // ring thickness in px (default 2.5)
  children: React.ReactNode;
  className?: string;
}

const STATUS_COLORS: Record<RingStatus, { ring: string; glow: string }> = {
  synced:     { ring: "#4ade80", glow: "rgba(74,222,128,0.5)"  },
  syncing:    { ring: "#a78bfa", glow: "rgba(167,139,250,0.5)" },
  processing: { ring: "#38bdf8", glow: "rgba(56,189,248,0.5)"  },
  warning:    { ring: "#fbbf24", glow: "rgba(251,191,36,0.5)"  },
  offline:    { ring: "#f87171", glow: "rgba(248,113,113,0.5)" },
};

export function AmbientStatusRing({
  status,
  size,
  thickness = 2.5,
  children,
  className = "",
}: AmbientStatusRingProps) {
  const level = effectiveAnimLevel();
  const { ring, glow } = STATUS_COLORS[status];
  const outer = size + thickness * 2 + 4;

  if (level === "off") {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}
      style={{ width: outer, height: outer }}>

      {/* Breathing glow */}
      {(status === "synced" || status === "offline" || status === "warning") && (
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          animate={{ opacity: [0.3, 0.75, 0.3], scale: [1, 1.07, 1] }}
          transition={{ duration: status === "synced" ? 3 : 1.8, repeat: Infinity, ease: "easeInOut" }}
          style={{
            background: `radial-gradient(circle, ${glow} 0%, rgba(0,0,0,0) 70%)`,
            borderRadius: "50%",
          }}
        />
      )}

      {/* Rotating gradient ring (syncing) */}
      {status === "syncing" && (
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          style={{
            background: `conic-gradient(from 0deg, ${ring}, #f472b6, ${ring})`,
            borderRadius: "50%",
            padding: thickness,
            mask: "radial-gradient(farthest-side, rgba(0,0,0,0) calc(100% - 3px), black calc(100% - 3px))",
            WebkitMask: "radial-gradient(farthest-side, rgba(0,0,0,0) calc(100% - 3px), black calc(100% - 3px))",
          }}
        />
      )}

      {/* Static / pulsing ring for non-syncing states */}
      {status !== "syncing" && (
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          animate={
            status === "processing"
              ? { boxShadow: [`0 0 0 0 ${glow}`, `0 0 0 6px rgba(0,0,0,0)`] }
              : {}
          }
          transition={{ duration: 1.1, repeat: Infinity }}
          style={{
            borderRadius: "50%",
            border: `${thickness}px solid ${ring}`,
            opacity: 0.85,
          }}
        />
      )}

      {/* Child (avatar) — centred */}
      <div className="relative z-10" style={{ width: size, height: size }}>
        {children}
      </div>
    </div>
  );
}
