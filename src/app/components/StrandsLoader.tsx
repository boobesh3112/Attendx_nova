/**
 * StrandsLoader — "React Bits Strands" style thinking animation.
 * Three animated strands that pulse and interweave, indicating AI processing.
 * GPU-accelerated via SVG transforms + CSS animations.
 */

import { motion } from "motion/react";

interface StrandsLoaderProps {
  size?: number;
  className?: string;
}

export function StrandsLoader({ size = 40, className = "" }: StrandsLoaderProps) {
  const strands = [
    { color: "#a78bfa", delay: 0,    dur: 1.2 },
    { color: "#f472b6", delay: 0.2,  dur: 1.4 },
    { color: "#38bdf8", delay: 0.4,  dur: 1.0 },
  ];

  return (
    <div
      className={`flex items-center gap-1 ${className}`}
      role="status"
      aria-label="Thinking…"
    >
      {strands.map((s, i) => (
        <motion.div
          key={i}
          style={{
            width: size * 0.12,
            borderRadius: 999,
            background: s.color,
            boxShadow: `0 0 8px ${s.color}80`,
          }}
          animate={{
            height: [size * 0.18, size * 0.65, size * 0.18],
            opacity: [0.5, 1, 0.5],
          }}
          transition={{
            duration: s.dur,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

/** Inline typing dots — classic 3-dot variation */
export function TypingDots({ color = "#a78bfa" }: { color?: string }) {
  return (
    <div className="flex items-center gap-1" role="status" aria-label="Typing…">
      {[0, 0.15, 0.3].map((delay, i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full"
          style={{ background: color }}
          animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.6, delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
