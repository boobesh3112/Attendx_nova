/**
 * AnimatedProgressBar — premium fill animation for AttendX.
 *
 * Features:
 *  • Starts at 0% on first viewport entry (IntersectionObserver)
 *  • Spring/ease-out fill over 900–1400ms
 *  • Animated gradient fill (purple→pink, emerald→cyan, etc.)
 *  • Soft glow matching attendance level (red/blue/emerald)
 *  • Single glossy shine sweep after fill completes
 *  • Percentage counter counts up in sync with the bar
 *  • Track fades in before fill begins
 *  • Desktop hover: slight brighten + scale + glow increase
 *  • Respects prefers-reduced-motion
 *  • Animates only once per mount (replay on page refresh)
 */

import { useRef, useEffect, useState, memo } from "react";
import { motion, useReducedMotion } from "motion/react";

// ─── Props ────────────────────────────────────────────────────────────────────

interface AnimatedProgressBarProps {
  /** 0–100 */
  value: number;
  /** Height in px (default 8) */
  height?: number;
  /** Additional delay stagger in ms (stacked on top of base delay) */
  delay?: number;
  /** Whether to show the percentage counter above the bar */
  showLabel?: boolean;
  /** Label for the left side */
  leftLabel?: string;
  /** Override gradient — default auto-selected from value */
  gradient?: string;
  /** Extra className on the container */
  className?: string;
  /** Total animation duration ms (default 1100) */
  duration?: number;
}

// ─── Colour helpers ───────────────────────────────────────────────────────────

function getGradient(value: number, override?: string): string {
  if (override) return override;
  if (value < 50) return "linear-gradient(90deg,#ef4444,#f97316)";      // red→orange
  if (value < 75) return "linear-gradient(90deg,#f59e0b,#eab308)";      // amber→yellow
  if (value < 90) return "linear-gradient(90deg,#a78bfa,#f472b6)";      // purple→pink
  return "linear-gradient(90deg,#10b981,#06b6d4)";                       // emerald→cyan
}

function getGlow(value: number): string {
  if (value < 50) return "rgba(239,68,68,0.35)";
  if (value < 75) return "rgba(245,158,11,0.3)";
  if (value < 90) return "rgba(167,139,250,0.4)";
  return "rgba(16,185,129,0.4)";
}

function getHoverGlow(value: number): string {
  if (value < 50) return "rgba(239,68,68,0.55)";
  if (value < 75) return "rgba(245,158,11,0.5)";
  if (value < 90) return "rgba(167,139,250,0.6)";
  return "rgba(16,185,129,0.6)";
}

// ─── Animated counter ─────────────────────────────────────────────────────────

function useCountUp(target: number, duration: number, started: boolean, reduced: boolean) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!started || reduced) { setDisplay(target); return; }
    startRef.current = null;
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out quart
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(Math.round(eased * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
      else setDisplay(target);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [started, target, duration, reduced]);

  return display;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const AnimatedProgressBar = memo(function AnimatedProgressBar({
  value,
  height = 8,
  delay = 0,
  showLabel = false,
  leftLabel,
  gradient,
  className = "",
  duration = 1100,
}: AnimatedProgressBarProps) {
  const reduced   = !!useReducedMotion();
  const ref        = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [shine,   setShine]   = useState(false);
  const [hovered, setHovered] = useState(false);

  // Trigger once on first viewport entry
  useEffect(() => {
    if (started) return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const t = setTimeout(() => {
            setStarted(true);
            // Shine sweep fires after the fill animation completes
            setTimeout(() => setShine(true), duration + delay + 200);
          }, delay);
          obs.disconnect();
          return () => clearTimeout(t);
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [started, delay, duration]);

  const clampedValue = Math.max(0, Math.min(100, value));
  const grad         = getGradient(clampedValue, gradient);
  const glow         = getGlow(clampedValue);
  const hoverGlow    = getHoverGlow(clampedValue);
  const displayPct   = useCountUp(clampedValue, duration, started, reduced);

  const fillW = reduced || !started ? `${clampedValue}%` : undefined;

  const transitionConfig = reduced
    ? { duration: 0 }
    : { duration: duration / 1000, ease: [0.25, 0.46, 0.45, 0.94] };

  return (
    <div
      ref={ref}
      className={`w-full ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Optional label row */}
      {(showLabel || leftLabel) && (
        <div className="flex justify-between items-center mb-1.5">
          {leftLabel && (
            <span className="text-white/60 text-xs">{leftLabel}</span>
          )}
          {showLabel && (
            <motion.span
              animate={{ opacity: started ? 1 : 0.4 }}
              transition={{ duration: 0.3 }}
              className={`text-xs font-bold ml-auto ${
                clampedValue >= 90 ? "text-emerald-400"
                  : clampedValue >= 75 ? "text-purple-300"
                  : clampedValue >= 50 ? "text-yellow-400"
                  : "text-red-400"
              }`}
            >
              {displayPct}%
            </motion.span>
          )}
        </div>
      )}

      {/* Track */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: delay / 1000 }}
        className="relative overflow-hidden"
        style={{
          height,
          borderRadius: height,
          background: "rgba(255,255,255,0.08)",
          boxShadow: "inset 0 1px 3px rgba(0,0,0,0.3)",
          transform: hovered ? "scaleY(1.06)" : "scaleY(1)",
          transition: "transform 0.2s ease",
        }}
      >
        {/* Fill bar */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: fillW ?? (started ? `${clampedValue}%` : "0%") }}
          transition={transitionConfig}
          style={{
            position: "absolute",
            inset: 0,
            height: "100%",
            borderRadius: height,
            background: grad,
            backgroundSize: "200% 100%",
            animation: started ? "progressGradientMove 2.5s linear infinite" : undefined,
            boxShadow: started
              ? `0 0 ${hovered ? 14 : 8}px ${hovered ? hoverGlow : glow}`
              : "none",
            transition: "box-shadow 0.3s ease",
            willChange: "width",
          }}
        >
          {/* Shine sweep — fires once after fill */}
          {shine && !reduced && (
            <motion.div
              initial={{ x: "-100%", opacity: 0.9 }}
              animate={{ x: "200%", opacity: 0 }}
              transition={{ duration: 0.65, ease: "easeInOut" }}
              style={{
                position: "absolute",
                inset: 0,
                width: "50%",
                borderRadius: height,
                background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)",
                pointerEvents: "none",
              }}
            />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
});

// ─── Gradient keyframe (injected once) ────────────────────────────────────────

if (typeof document !== "undefined" && !document.getElementById("apb-style")) {
  const s = document.createElement("style");
  s.id = "apb-style";
  s.textContent = `
    @keyframes progressGradientMove {
      0%   { background-position: 0%   50%; }
      50%  { background-position: 100% 50%; }
      100% { background-position: 0%   50%; }
    }
  `;
  document.head.appendChild(s);
}
