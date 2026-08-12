/**
 * PatternLock — 3×3 dot grid for pattern-based authentication.
 *
 * Usage modes:
 *   "setup"    — Draw twice to confirm; calls onComplete(pattern) on success
 *   "verify"   — Draw once; calls onComplete(pattern) with the drawn pattern;
 *                caller compares against stored pattern
 *
 * Pattern is stored/compared as a dash-joined dot-index string: "0-1-4-7-8"
 */

import { useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, X, RotateCcw } from "lucide-react";

// ─── Utilities ────────────────────────────────────────────────────────────────

const STORAGE_KEY = "attendx_pattern";

export const patternAuth = {
  save(pattern: string)    { try { localStorage.setItem(STORAGE_KEY, pattern); } catch {} },
  load(): string | null    { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } },
  remove()                 { try { localStorage.removeItem(STORAGE_KEY); } catch {} },
  has(): boolean           { return !!this.load(); },
  verify(p: string): boolean { return p === this.load(); },
};

// ─── Geometry ─────────────────────────────────────────────────────────────────

const DOT_COUNT = 9;
const GRID = 3;
const DOT_R = 10;       // circle radius px
const HIT_R = 36;       // hit-test radius px

function dotPos(idx: number, size: number): { x: number; y: number } {
  const col = idx % GRID;
  const row = Math.floor(idx / GRID);
  const step = size / GRID;
  const x = step * (col + 0.5);
  const y = step * (row + 0.5);
  return { x, y };
}

function hitTest(
  px: number,
  py: number,
  idx: number,
  size: number
): boolean {
  const { x, y } = dotPos(idx, size);
  return Math.hypot(px - x, py - y) < HIT_R;
}

// ─── PatternLock component ────────────────────────────────────────────────────

interface PatternLockProps {
  mode: "setup" | "verify";
  onComplete: (pattern: string) => void;
  onError?: (msg: string) => void;
  /** Minimum dots required (default 4) */
  minDots?: number;
}

type Phase = "idle" | "first" | "confirm" | "done" | "error";

export function PatternLock({
  mode,
  onComplete,
  onError,
  minDots = 4,
}: PatternLockProps) {
  const svgRef  = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState(240);
  const [selected, setSelected] = useState<number[]>([]);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [firstPattern, setFirstPattern] = useState<string>("");
  const [shake, setShake] = useState(false);

  // Measure container
  useEffect(() => {
    if (!svgRef.current) return;
    const ob = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      setSize(Math.min(w, 280));
    });
    ob.observe(svgRef.current.parentElement!);
    return () => ob.disconnect();
  }, []);

  const svgPoint = useCallback(
    (e: React.TouchEvent | React.MouseEvent) => {
      const el = svgRef.current;
      if (!el) return { px: 0, py: 0 };
      const rect = el.getBoundingClientRect();
      const clientX = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
      return { px: clientX - rect.left, py: clientY - rect.top };
    },
    []
  );

  const trySelect = useCallback(
    (px: number, py: number) => {
      for (let i = 0; i < DOT_COUNT; i++) {
        if (hitTest(px, py, i, size)) {
          setSelected((prev) => {
            if (prev.includes(i)) return prev;
            return [...prev, i];
          });
          break;
        }
      }
    },
    [size]
  );

  const onStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (phase === "done") return;
    setDrawing(true);
    setSelected([]);
    setCursor(null);
    const { px, py } = svgPoint(e);
    trySelect(px, py);
    setCursor({ x: px, y: py });
  };

  const onMove = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!drawing) return;
    const { px, py } = svgPoint(e);
    trySelect(px, py);
    setCursor({ x: px, y: py });
  };

  const onEnd = useCallback(() => {
    if (!drawing) return;
    setDrawing(false);
    setCursor(null);
    if (selected.length < minDots) {
      setShake(true);
      setTimeout(() => { setShake(false); setSelected([]); }, 600);
      onError?.(`Connect at least ${minDots} dots`);
      return;
    }
    const pattern = selected.join("-");
    if (mode === "verify") {
      onComplete(pattern);
      setSelected([]);
      return;
    }
    // Setup mode: two-phase confirmation
    if (phase === "idle" || phase === "error") {
      setFirstPattern(pattern);
      setPhase("first");
      setTimeout(() => setSelected([]), 600);
    } else if (phase === "first") {
      if (pattern === firstPattern) {
        setPhase("done");
        onComplete(pattern);
      } else {
        setPhase("error");
        setShake(true);
        setTimeout(() => { setShake(false); setSelected([]); }, 600);
        onError?.("Patterns didn't match. Draw again.");
        setFirstPattern("");
        setTimeout(() => setPhase("idle"), 700);
      }
    }
  }, [drawing, selected, minDots, mode, phase, firstPattern, onComplete, onError]);

  // Dot colour
  const dotColor = (idx: number) => {
    if (!selected.includes(idx)) return "rgba(255,255,255,0.2)";
    if (shake) return "#ef4444";
    if (phase === "done") return "#10b981";
    return "#a78bfa";
  };

  const lineColor = shake ? "#ef4444" : phase === "done" ? "#10b981" : "#a78bfa";

  // All points in draw order
  const pts = selected.map((i) => dotPos(i, size));

  const statusMsg = () => {
    if (mode === "verify") return "Draw your pattern";
    if (phase === "idle" || phase === "error") return "Draw a pattern";
    if (phase === "first") return "Draw again to confirm";
    if (phase === "done") return "Pattern set!";
    return "";
  };

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      {/* Status */}
      <p className="text-white/60 text-sm text-center">{statusMsg()}</p>

      {/* SVG canvas */}
      <motion.div
        animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
        className="touch-none"
        style={{ width: size, height: size }}
      >
        <svg
          ref={svgRef}
          width={size}
          height={size}
          onMouseDown={onStart}
          onMouseMove={onMove}
          onMouseUp={onEnd}
          onMouseLeave={onEnd}
          onTouchStart={onStart}
          onTouchMove={onMove}
          onTouchEnd={onEnd}
          data-cursor="crosshair"
          style={{ cursor: drawing ? "crosshair" : "pointer", touchAction: "none" }}
        >
          {/* Connecting lines between selected dots */}
          {pts.map((p, i) => {
            if (i === 0) return null;
            const prev = pts[i - 1];
            return (
              <line
                key={`line-${i}`}
                x1={prev.x} y1={prev.y}
                x2={p.x} y2={p.y}
                stroke={lineColor}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeOpacity={0.7}
              />
            );
          })}

          {/* Line to cursor (live tracking) */}
          {drawing && cursor && pts.length > 0 && (
            <line
              x1={pts[pts.length - 1].x} y1={pts[pts.length - 1].y}
              x2={cursor.x} y2={cursor.y}
              stroke={lineColor}
              strokeWidth={2}
              strokeLinecap="round"
              strokeOpacity={0.4}
              strokeDasharray="4 4"
            />
          )}

          {/* Live specified drawing cursor reticle on PatternLock */}
          {drawing && cursor && (
            <g transform={`translate(${cursor.x}, ${cursor.y})`} className="pointer-events-none">
              <circle r={14} fill="rgba(167, 139, 250, 0.15)" stroke={lineColor} strokeWidth={1.5} />
              <circle r={3} fill={lineColor} />
              <line x1={-9} y1={0} x2={9} y2={0} stroke={lineColor} strokeWidth={1.5} />
              <line x1={0} y1={-9} x2={0} y2={9} stroke={lineColor} strokeWidth={1.5} />
            </g>
          )}

          {/* Dots */}
          {Array.from({ length: DOT_COUNT }, (_, i) => {
            const { x, y } = dotPos(i, size);
            const active = selected.includes(i);
            return (
              <g key={i}>
                {/* Hit zone (invisible) */}
                <circle cx={x} cy={y} r={HIT_R} fill="transparent" />
                {/* Outer ring when active */}
                {active && (
                  <circle
                    cx={x} cy={y}
                    r={DOT_R + 6}
                    fill="none"
                    stroke={lineColor}
                    strokeWidth={1.5}
                    strokeOpacity={0.4}
                  />
                )}
                {/* Main dot */}
                <circle
                  cx={x} cy={y}
                  r={DOT_R}
                  fill={dotColor(i)}
                  style={{ transition: "fill 0.15s" }}
                />
                {/* Order number inside active dot */}
                {active && (
                  <text
                    x={x} y={y + 1}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={10}
                    fill="white"
                    fontWeight="bold"
                  >
                    {selected.indexOf(i) + 1}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </motion.div>

      {/* Reset button */}
      {selected.length > 0 && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => { setSelected([]); setPhase("idle"); setFirstPattern(""); }}
          className="flex items-center gap-1.5 text-white/40 hover:text-white/70 text-xs transition-colors"
        >
          <RotateCcw size={12} /> Reset
        </motion.button>
      )}
    </div>
  );
}
