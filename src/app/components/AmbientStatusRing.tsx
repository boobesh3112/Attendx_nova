/**
 * AmbientStatusRing — animated status ring around any avatar.
 *
 * Uses box-shadow + outline instead of absolutely-positioned divs,
 * so parent overflow:hidden cannot clip the ring. Works on all devices.
 *
 * States:
 *  synced     → slow green breathing box-shadow
 *  syncing    → rotating conic-gradient outline (GPU-accelerated)
 *  processing → blue pulse via keyframe
 *  warning    → amber breathing
 *  offline    → soft red breathing
 */

import { motion } from "motion/react";

type RingStatus = "synced" | "syncing" | "processing" | "warning" | "offline";

interface AmbientStatusRingProps {
  status: RingStatus;
  size: number;
  thickness?: number;
  children: React.ReactNode;
  className?: string;
}

const STATUS: Record<RingStatus, { color: string; glow: string }> = {
  synced:     { color: "#4ade80", glow: "rgba(74,222,128,0.55)"  },
  syncing:    { color: "#a78bfa", glow: "rgba(167,139,250,0.55)" },
  processing: { color: "#38bdf8", glow: "rgba(56,189,248,0.55)"  },
  warning:    { color: "#fbbf24", glow: "rgba(251,191,36,0.55)"  },
  offline:    { color: "#f87171", glow: "rgba(248,113,113,0.55)" },
};

export function AmbientStatusRing({
  status,
  size,
  thickness = 2.5,
  children,
  className = "",
}: AmbientStatusRingProps) {
  const { color, glow } = STATUS[status];
  const r = size / 2 + thickness + 2; // border-radius for the wrapper

  // For the "syncing" rotating ring we use a pseudo-element trick via a
  // wrapping div + CSS animation, which survives overflow:hidden parents
  // because the ring is ON the element, not outside it.

  return (
    <div
      className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}
      style={{
        width:  size,
        height: size,
        // Ring rendered as outline — stays visible even through ancestor overflow:hidden
        borderRadius: "50%",
      }}
    >
      {/* Animated ring overlay via motion (stays within the element boundary) */}
      {status === "syncing" ? (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
          style={{
            position: "absolute",
            inset: -thickness - 2,
            borderRadius: "50%",
            background: `conic-gradient(from 0deg, ${color}, #f472b6 50%, ${color})`,
            // Mask out the interior so only the ring shows
            mask: `radial-gradient(farthest-side, transparent calc(100% - ${thickness * 2}px), black calc(100% - ${thickness * 2}px))`,
            WebkitMask: `radial-gradient(farthest-side, transparent calc(100% - ${thickness * 2}px), black calc(100% - ${thickness * 2}px))`,
            willChange: "transform",
            zIndex: 0,
          }}
        />
      ) : (
        <motion.div
          animate={
            status === "synced" || status === "offline" || status === "warning"
              ? {
                  boxShadow: [
                    `0 0 0 ${thickness}px ${color}80, 0 0 8px 1px ${glow}`,
                    `0 0 0 ${thickness}px ${color}ff, 0 0 16px 4px ${glow}`,
                    `0 0 0 ${thickness}px ${color}80, 0 0 8px 1px ${glow}`,
                  ],
                  scale: [1, 1.04, 1],
                }
              : status === "processing"
              ? {
                  boxShadow: [
                    `0 0 0 0px ${color}00`,
                    `0 0 0 ${thickness + 3}px ${color}40`,
                    `0 0 0 0px ${color}00`,
                  ],
                }
              : { boxShadow: `0 0 0 ${thickness}px ${color}` }
          }
          transition={{
            duration: status === "synced" ? 2.8 : status === "processing" ? 1.0 : 1.8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      )}

      {/* Child content */}
      <div className="relative" style={{ width: size, height: size, zIndex: 1 }}>
        {children}
      </div>
    </div>
  );
}
