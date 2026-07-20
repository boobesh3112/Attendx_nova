/**
 * DonutChart — animated SVG donut chart with premium effects.
 *
 * Features:
 *  • Slices draw from 0° clockwise with spring-like easing
 *  • Each slice staggers entry
 *  • Center value counts up
 *  • Hover/tap enlarges selected slice
 *  • Glow matching slice color
 *  • Legend with animated entry
 *  • Respects animationLevel & prefers-reduced-motion
 */

import { useState, useRef, useEffect, useMemo, memo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
  gradient?: [string, string]; // [start, end]
}

interface DonutChartProps {
  slices: DonutSlice[];
  /** Text shown in the centre */
  centerLabel?: string;
  /** Number shown in the centre (animated) */
  centerValue?: number;
  centerUnit?: string;
  size?: number;
  thickness?: number;
  className?: string;
  /** Delay before animation starts (ms) */
  delay?: number;
}

const MIN_SLICE_ANGLE = 4; // deg — don't render slices below this

function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(
  cx: number, cy: number, r: number,
  startDeg: number, endDeg: number
): string {
  if (Math.abs(endDeg - startDeg) >= 360) endDeg = startDeg + 359.99;
  const s = polarToXY(cx, cy, r, startDeg);
  const e = polarToXY(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

// ─── Counter ──────────────────────────────────────────────────────────────────

function useCount(target: number, dur: number, go: boolean, reduced: boolean) {
  const [v, setV] = useState(reduced ? target : 0);
  const raf = useRef(0);
  const t0  = useRef<number | null>(null);
  useEffect(() => {
    if (!go || reduced) { setV(target); return; }
    t0.current = null;
    const tick = (now: number) => {
      if (t0.current === null) t0.current = now;
      const p = Math.min((now - t0.current) / dur, 1);
      setV(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [go, target, dur, reduced]);
  return v;
}

// ─── SVG arc path animated from 0 → full ─────────────────────────────────────

function AnimatedArc({
  cx, cy, r, thickness, startDeg, endDeg,
  color, gradient, gradId, isSelected, reduced, delay,
}: {
  cx: number; cy: number; r: number; thickness: number;
  startDeg: number; endDeg: number;
  color: string; gradient?: [string, string];
  gradId: string; isSelected: boolean;
  reduced: boolean; delay: number;
}) {
  const [progress, setProgress] = useState(reduced ? 1 : 0);
  const raf = useRef(0);
  const t0  = useRef<number | null>(null);
  const dur = 900;

  useEffect(() => {
    if (reduced) { setProgress(1); return; }
    const timer = setTimeout(() => {
      t0.current = null;
      const tick = (now: number) => {
        if (t0.current === null) t0.current = now;
        const p = Math.min((now - t0.current) / dur, 1);
        setProgress(1 - Math.pow(1 - p, 3));
        if (p < 1) raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    }, delay);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf.current); };
  }, [delay, reduced]);

  const sweep = (endDeg - startDeg) * progress;
  const d = describeArc(cx, cy, r, startDeg, startDeg + sweep);
  const scale = isSelected ? 1.06 : 1;

  return (
    <>
      {gradient && (
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor={gradient[0]} />
            <stop offset="100%" stopColor={gradient[1]} />
          </linearGradient>
        </defs>
      )}
      <path
        d={d}
        stroke={gradient ? `url(#${gradId})` : color}
        strokeWidth={isSelected ? thickness + 4 : thickness}
        fill="none"
        strokeLinecap="round"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: `${cx}px ${cy}px`,
          transition: "stroke-width 0.25s ease, transform 0.25s ease",
          filter: isSelected ? `drop-shadow(0 0 8px ${color})` : undefined,
          willChange: "transform",
        }}
      />
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export const DonutChart = memo(function DonutChart({
  slices,
  centerLabel = "Total",
  centerValue,
  centerUnit = "%",
  size = 180,
  thickness = 22,
  className = "",
  delay = 0,
}: DonutChartProps) {
  const reduced   = !!useReducedMotion();
  const level     = effectiveAnimLevel();
  const ref        = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  // Viewport trigger
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setStarted(true); obs.disconnect(); } },
      { threshold: 0.3 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const total = useMemo(() => slices.reduce((s, x) => s + x.value, 0), [slices]);
  const cVal  = centerValue ?? total;
  const countVal = useCount(cVal, 1000, started, reduced || level === "off");

  const cx = size / 2, cy = size / 2;
  const r  = (size - thickness * 2) / 2;

  // Build arc segments
  const arcs = useMemo(() => {
    let deg = 0;
    return slices.map((s, i) => {
      const fraction = total > 0 ? s.value / total : 0;
      const sweep    = fraction * 360;
      const start    = deg;
      deg += sweep;
      return { ...s, start, sweep, i };
    }).filter(a => a.sweep >= MIN_SLICE_ANGLE);
  }, [slices, total]);

  // Empty ring when no data
  const isEmpty = total === 0;

  return (
    <div ref={ref} className={`flex flex-col items-center gap-4 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={thickness}
          />

          {isEmpty ? (
            <circle cx={cx} cy={cy} r={r} fill="none"
              stroke="rgba(255,255,255,0.12)" strokeWidth={thickness}
              strokeDasharray="6 4" />
          ) : (
            arcs.map((arc, i) => (
              <AnimatedArc
                key={arc.label}
                cx={cx} cy={cy} r={r} thickness={thickness}
                startDeg={arc.start} endDeg={arc.start + arc.sweep}
                color={arc.color}
                gradient={arc.gradient}
                gradId={`dg-${arc.label.replace(/\s/g, "")}-${i}`}
                isSelected={selected === i}
                reduced={reduced || level === "off"}
                delay={delay + i * 110}
              />
            ))
          )}
        </svg>

        {/* Centre content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <motion.span
            className="text-white font-bold tabular-nums"
            style={{ fontSize: size * 0.16 }}
            animate={started ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.4, delay: (delay + 400) / 1000 }}
          >
            {isEmpty ? "—" : `${countVal}${centerUnit}`}
          </motion.span>
          <motion.span
            className="text-white/45 font-medium"
            style={{ fontSize: size * 0.09 }}
            animate={started ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.4, delay: (delay + 600) / 1000 }}
          >
            {centerLabel}
          </motion.span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {arcs.map((arc, i) => (
          <motion.button
            key={arc.label}
            initial={{ opacity: 0, y: 8 }}
            animate={started ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: (delay + 500 + i * 80) / 1000, duration: 0.3 }}
            onClick={() => setSelected(selected === i ? null : i)}
            className="flex items-center gap-1.5 text-xs focus:outline-none"
          >
            <motion.div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ background: arc.color }}
              animate={{ scale: selected === i ? 1.4 : 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            />
            <span className={`font-medium transition-colors ${selected === i ? "text-white" : "text-white/60"}`}>
              {arc.label}
              <span className="ml-1 text-white/40">({arc.value})</span>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
});
