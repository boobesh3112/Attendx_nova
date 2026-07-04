import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
/**
 * GlowBorder — wraps any element with an animated gradient border + soft glow.
 * Three intensity levels; respects animationLevel.
 */

import { motion } from "motion/react";

type Intensity = "subtle" | "medium" | "vivid";

interface GlowBorderProps {
  children: React.ReactNode;
  className?: string;
  intensity?: Intensity;
  colors?: string[];   // CSS gradient stops
  radius?: string;     // border-radius, default "1rem"
  animated?: boolean;  // rotate the gradient, default true
  speed?: number;      // animation duration in seconds, default 4
}

const DEFAULTS: Record<Intensity, { opacity: number; blur: string }> = {
  subtle: { opacity: 0.35, blur: "0px"  },
  medium: { opacity: 0.6,  blur: "2px"  },
  vivid:  { opacity: 1,    blur: "4px"  },
};


export function GlowBorder({
  children,
  className = "",
  intensity = "medium",
  colors = ["#a78bfa", "#f472b6", "#38bdf8", "#a78bfa"],
  radius = "1rem",
  animated = true,
  speed = 4,
}: GlowBorderProps) {
  const level = getAnimLevel();
  const { opacity, blur } = DEFAULTS[intensity];

  const gradient = `linear-gradient(135deg, ${colors.join(", ")})`;
  const shouldAnimate = animated && level !== "off";

  return (
    <div
      className={`relative ${className}`}
      style={{ borderRadius: radius }}
    >
      {/* Animated gradient border */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          borderRadius: `calc(${radius} + 1px)`,
          padding: "1.5px",
          background: gradient,
          backgroundSize: shouldAnimate ? "300% 300%" : "100% 100%",
          animation: shouldAnimate ? `glowBorderRotate ${speed}s linear infinite` : undefined,
          opacity,
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
        }}
        aria-hidden
      />

      {/* Soft outer glow */}
      {level !== "off" && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius: radius,
            boxShadow: `0 0 ${intensity === "vivid" ? 28 : intensity === "medium" ? 16 : 8}px ${colors[0]}40`,
            filter: blur !== "0px" ? `blur(${blur})` : undefined,
          }}
          animate={{ opacity: [opacity * 0.6, opacity, opacity * 0.6] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden
        />
      )}

      {children}
    </div>
  );
}
