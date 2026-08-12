/**
 * CustomCursor — 5 Types of Animated Custom Cursors for Desktop.
 *
 * Types:
 *   1. "default"   - Glowing Dot + Trail Particles + Expansion Ring
 *   2. "crosshair" - Cyber Target Lock with rotating reticle & laser ticks
 *   3. "aurora"    - Aurora Comet Star with shimmering stardust trail
 *   4. "halo"      - Double Neon Halo (counter-rotating Cyan & Magenta rings)
 *   5. "galaxy"    - Orbital Galaxy Core with 3 spinning satellite mini-orbs
 *
 * Features:
 *   • Hides native OS cursor on desktop
 *   • Responds to hover on interactive elements (<button>, <a>, [data-cursor="pointer"])
 *   • Custom click burst effects for each cursor style
 *   • Disabled on touch devices and when animation mode is "off"
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence, useSpring } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";
import { useCursorType, type CursorType } from "../utils/cursorSystem";

const TRAIL_COUNT = 8;
const GLOW_COLOR  = "rgba(167,139,250,0.85)";
const RING_COLOR  = "rgba(167,139,250,0.45)";

interface Burst {
  id: number;
  x: number;
  y: number;
  type: CursorType;
}

interface Sparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
}

// Detect interactive elements and requested cursor overrides
interface InteractiveInfo {
  interactive: boolean;
  type: CursorType | "crosshair" | null;
}

function getInteractiveInfo(el: Element | null): InteractiveInfo {
  if (!el) return { interactive: false, type: null };
  let node: Element | null = el;
  while (node) {
    const tag  = node.tagName.toLowerCase();
    const role = node.getAttribute("role");
    const cur  = node.getAttribute("data-cursor");

    if (cur === "crosshair" || node.classList.contains("cursor-crosshair")) {
      return { interactive: true, type: "crosshair" };
    }
    if (cur === "pointer" || cur === "grab" ||
        tag === "a" || tag === "button" || tag === "input" || tag === "select" ||
        tag === "textarea" || tag === "label" || tag === "summary" || tag === "option" ||
        tag === "canvas" || tag === "svg" || role === "button" || role === "link" ||
        role === "checkbox" || role === "tab" || role === "dialog" || role === "menuitem" ||
        node.classList.contains("cursor-pointer") || node.classList.contains("cursor-grab") ||
        node.classList.contains("cursor-grabbing") || Boolean((node as HTMLElement).onclick)) {
      return { interactive: true, type: null };
    }
    node = node.parentElement;
  }
  return { interactive: false, type: null };
}

// Backward compatible helper
function isInteractive(el: Element | null): boolean {
  return getInteractiveInfo(el).interactive;
}

// ─── 1. Default Trail Dot ──────────────────────────────────────────────────────

function TrailDot({ x, y, index }: { x: number; y: number; index: number }) {
  const stiffness = Math.max(80, 180 - index * 14);
  const damping   = Math.max(12, 20 - index * 0.5);

  const springX = useSpring(x, { stiffness, damping });
  const springY = useSpring(y, { stiffness, damping });

  useEffect(() => { springX.set(x); }, [x, springX]);
  useEffect(() => { springY.set(y); }, [y, springY]);

  const size    = Math.max(3, 10 - index * 0.9);
  const opacity = Math.max(0.08, 0.7 - index * 0.08);

  return (
    <motion.div
      style={{
        position: "fixed",
        top: 0, left: 0,
        x: springX, y: springY,
        width: size, height: size,
        borderRadius: "50%",
        background: GLOW_COLOR,
        opacity,
        translateX: "-50%", translateY: "-50%",
        pointerEvents: "none",
        zIndex: 999998,
        willChange: "transform",
        filter: `blur(${Math.min(2, index * 0.25)}px)`,
      }}
      aria-hidden
    />
  );
}

// ─── Burst Particle Renderers per Cursor Type ─────────────────────────────────

function BurstParticles({ burst, onDone }: { burst: Burst; onDone: () => void }) {
  if (burst.type === "crosshair") {
    // Cyber Laser Crosshair burst
    return (
      <>
        {[0, 90, 180, 270].map((angle, i) => {
          const rad = (angle * Math.PI) / 180;
          const dx = Math.cos(rad) * 32;
          const dy = Math.sin(rad) * 32;
          return (
            <motion.div
              key={i}
              initial={{ x: burst.x, y: burst.y, opacity: 1, scale: 1 }}
              animate={{ x: burst.x + dx, y: burst.y + dy, opacity: 0, scale: 0.2 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              onAnimationComplete={i === 0 ? onDone : undefined}
              style={{
                position: "fixed",
                top: 0, left: 0,
                width: 14, height: 2,
                background: "#38bdf8",
                boxShadow: "0 0 10px #38bdf8",
                transform: `translate(-50%, -50%) rotate(${angle}deg)`,
                pointerEvents: "none",
                zIndex: 999997,
              }}
              aria-hidden
            />
          );
        })}
      </>
    );
  }

  if (burst.type === "aurora") {
    // Aurora Starburst
    const colors = ["#34d399", "#a78bfa", "#f472b6", "#38bdf8", "#fbbf24"];
    return (
      <>
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const dist = 28;
          const dx = Math.cos(angle) * dist;
          const dy = Math.sin(angle) * dist;
          const color = colors[i % colors.length];
          return (
            <motion.div
              key={i}
              initial={{ x: burst.x, y: burst.y, opacity: 1, scale: 1.2 }}
              animate={{ x: burst.x + dx, y: burst.y + dy, opacity: 0, scale: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              onAnimationComplete={i === 0 ? onDone : undefined}
              style={{
                position: "fixed",
                top: 0, left: 0,
                width: 6, height: 6,
                borderRadius: "50%",
                background: color,
                boxShadow: `0 0 8px ${color}`,
                translateX: "-50%", translateY: "-50%",
                pointerEvents: "none",
                zIndex: 999997,
              }}
              aria-hidden
            />
          );
        })}
      </>
    );
  }

  if (burst.type === "halo") {
    // Neon Shockwave Dual Rings
    return (
      <>
        <motion.div
          initial={{ x: burst.x, y: burst.y, width: 10, height: 10, opacity: 1 }}
          animate={{ width: 60, height: 60, opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          style={{
            position: "fixed",
            top: 0, left: 0,
            borderRadius: "50%",
            border: "2px solid #06b6d4",
            boxShadow: "0 0 16px #06b6d4",
            translateX: "-50%", translateY: "-50%",
            pointerEvents: "none",
            zIndex: 999997,
          }}
          aria-hidden
        />
        <motion.div
          initial={{ x: burst.x, y: burst.y, width: 6, height: 6, opacity: 1 }}
          animate={{ width: 44, height: 44, opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut", delay: 0.05 }}
          onAnimationComplete={onDone}
          style={{
            position: "fixed",
            top: 0, left: 0,
            borderRadius: "50%",
            border: "2px solid #ec4899",
            boxShadow: "0 0 16px #ec4899",
            translateX: "-50%", translateY: "-50%",
            pointerEvents: "none",
            zIndex: 999997,
          }}
          aria-hidden
        />
      </>
    );
  }

  if (burst.type === "galaxy") {
    // Cosmic Supernova Burst
    const colors = ["#fbbf24", "#f472b6", "#a78bfa"];
    return (
      <>
        {Array.from({ length: 9 }).map((_, i) => {
          const angle = (i / 9) * Math.PI * 2;
          const dist = 32;
          const dx = Math.cos(angle) * dist;
          const dy = Math.sin(angle) * dist;
          return (
            <motion.div
              key={i}
              initial={{ x: burst.x, y: burst.y, opacity: 1, scale: 1 }}
              animate={{ x: burst.x + dx, y: burst.y + dy, opacity: 0, scale: 0 }}
              transition={{ duration: 0.42, ease: "easeOut" }}
              onAnimationComplete={i === 0 ? onDone : undefined}
              style={{
                position: "fixed",
                top: 0, left: 0,
                width: 6, height: 6,
                borderRadius: "50%",
                background: colors[i % colors.length],
                boxShadow: `0 0 12px ${colors[i % colors.length]}`,
                translateX: "-50%", translateY: "-50%",
                pointerEvents: "none",
                zIndex: 999997,
              }}
              aria-hidden
            />
          );
        })}
      </>
    );
  }

  // Default burst
  const count = 6;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const dx    = Math.cos(angle) * 22;
        const dy    = Math.sin(angle) * 22;
        return (
          <motion.div
            key={i}
            initial={{ x: burst.x, y: burst.y, opacity: 0.9, scale: 1 }}
            animate={{ x: burst.x + dx, y: burst.y + dy, opacity: 0, scale: 0 }}
            transition={{ duration: 0.38, ease: "easeOut" }}
            onAnimationComplete={i === 0 ? onDone : undefined}
            style={{
              position: "fixed",
              top: 0, left: 0,
              width: 5, height: 5,
              borderRadius: "50%",
              background: GLOW_COLOR,
              translateX: "-50%", translateY: "-50%",
              pointerEvents: "none",
              zIndex: 999997,
            }}
            aria-hidden
          />
        );
      })}
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CustomCursor() {
  const [baseCursorType] = useCursorType();
  const level            = effectiveAnimLevel();
  const isCoarse         = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

  const [pos, setPos]                 = useState({ x: -200, y: -200 });
  const [hovering, setHovering]       = useState(false);
  const [overrideType, setOverride]   = useState<CursorType | null>(null);
  const [active, setActive]           = useState(false);
  const [bursts, setBursts]           = useState<Burst[]>([]);
  const [sparkles, setSparkles]       = useState<Sparkle[]>([]);
  const burstId                       = useRef(0);
  const sparkleId                     = useRef(0);
  const lastSparklePos                = useRef({ x: -200, y: -200 });

  const effectiveType = overrideType || baseCursorType;

  // Spring positioning for main cursor element
  const dotX = useSpring(-200, { stiffness: 600, damping: 30 });
  const dotY = useSpring(-200, { stiffness: 600, damping: 30 });

  const onMove = useCallback((e: MouseEvent) => {
    const cx = e.clientX;
    const cy = e.clientY;
    setPos({ x: cx, y: cy });
    dotX.set(cx);
    dotY.set(cy);

    const info = getInteractiveInfo(e.target as Element);
    setHovering(info.interactive);
    if (info.type === "crosshair") {
      setOverride("crosshair");
    } else {
      setOverride(null);
    }

    // For "aurora" cursor: spawn floating sparkle particles on movement
    if (effectiveType === "aurora") {
      const dist = Math.hypot(cx - lastSparklePos.current.x, cy - lastSparklePos.current.y);
      if (dist > 18) {
        lastSparklePos.current = { x: cx, y: cy };
        const colors = ["#34d399", "#a78bfa", "#f472b6", "#38bdf8"];
        const newSparkle: Sparkle = {
          id: ++sparkleId.current,
          x: cx + (Math.random() * 12 - 6),
          y: cy + (Math.random() * 12 - 6),
          size: Math.random() * 4 + 3,
          color: colors[Math.floor(Math.random() * colors.length)],
        };
        setSparkles(prev => [...prev.slice(-12), newSparkle]);
      }
    }
  }, [dotX, dotY, effectiveType]);

  const onClick = useCallback((e: MouseEvent) => {
    setBursts(prev => [...prev, { id: ++burstId.current, x: e.clientX, y: e.clientY, type: effectiveType }]);
  }, [effectiveType]);

  useEffect(() => {
    if (level === "off" || isCoarse) return;
    setActive(true);

    // Inject global stylesheet ensuring native cursor is hidden across all modals and portals
    const styleEl = document.createElement("style");
    styleEl.id = "attendx-custom-cursor-style";
    styleEl.textContent = `
      html, body, *, *::before, *::after {
        cursor: none !important;
      }
    `;
    document.head.appendChild(styleEl);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("click", onClick, { passive: true });
    return () => {
      const existing = document.getElementById("attendx-custom-cursor-style");
      if (existing) existing.remove();
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("click", onClick);
      setActive(false);
    };
  }, [level, isCoarse, onMove, onClick]);

  if (!active || level === "off" || isCoarse) return null;

  return (
    <>
      {/* ── TYPE 1: DEFAULT TRAIL ── */}
      {effectiveType === "default" && (
        <>
          {Array.from({ length: TRAIL_COUNT }, (_, i) => (
            <TrailDot key={i} index={i + 1} x={pos.x} y={pos.y} />
          ))}
          <motion.div
            style={{
              position: "fixed",
              top: 0, left: 0,
              x: dotX, y: dotY,
              translateX: "-50%", translateY: "-50%",
              pointerEvents: "none",
              zIndex: 999999,
              willChange: "transform",
            }}
            aria-hidden
          >
            <motion.div
              animate={hovering
                ? { width: 40, height: 40, background: "rgba(0,0,0,0)", border: `2px solid ${RING_COLOR}`,
                    boxShadow: `0 0 16px ${RING_COLOR}, 0 0 32px ${RING_COLOR}` }
                : { width: 12, height: 12, background: GLOW_COLOR, border: "2px solid rgba(0,0,0,0)",
                    boxShadow: `0 0 10px ${GLOW_COLOR}, 0 0 20px rgba(167,139,250,0.45)` }
              }
              transition={{ type: "spring", stiffness: 400, damping: 26 }}
              style={{ borderRadius: "50%" }}
            />
          </motion.div>
        </>
      )}

      {/* ── TYPE 2: CYBER TARGET CROSSHAIR ── */}
      {effectiveType === "crosshair" && (
        <motion.div
          style={{
            position: "fixed",
            top: 0, left: 0,
            x: dotX, y: dotY,
            translateX: "-50%", translateY: "-50%",
            pointerEvents: "none",
            zIndex: 999999,
            willChange: "transform",
          }}
          aria-hidden
        >
          {/* Outer rotating sci-fi square target */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            style={{
              width: hovering ? 44 : 28,
              height: hovering ? 44 : 28,
              border: hovering ? "1.5px dashed #38bdf8" : "1.5px solid rgba(56,189,248,0.5)",
              borderRadius: "6px",
              boxShadow: hovering ? "0 0 18px rgba(56,189,248,0.7)" : "0 0 8px rgba(56,189,248,0.3)",
              transition: "all 0.2s ease-out",
            }}
          />
          {/* Center precision laser dot */}
          <motion.div
            animate={hovering ? { scale: 1.5, background: "#38bdf8" } : { scale: 1, background: "#818cf8" }}
            style={{
              position: "absolute",
              top: "50%", left: "50%",
              width: 5, height: 5,
              borderRadius: "50%",
              translateX: "-50%", translateY: "-50%",
              boxShadow: "0 0 10px #38bdf8",
            }}
          />
          {/* Precision laser reticle lines */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div style={{ position: "absolute", top: hovering ? -18 : -12, left: -0.5, width: 1, height: 6, background: "#38bdf8" }} />
            <div style={{ position: "absolute", bottom: hovering ? -18 : -12, left: -0.5, width: 1, height: 6, background: "#38bdf8" }} />
            <div style={{ position: "absolute", left: hovering ? -18 : -12, top: -0.5, width: 6, height: 1, background: "#38bdf8" }} />
            <div style={{ position: "absolute", right: hovering ? -18 : -12, top: -0.5, width: 6, height: 1, background: "#38bdf8" }} />
          </div>
        </motion.div>
      )}

      {/* ── TYPE 3: AURORA COMET ── */}
      {effectiveType === "aurora" && (
        <>
          {/* Drifting stardust particles */}
          {sparkles.map(s => (
            <motion.div
              key={s.id}
              initial={{ x: s.x, y: s.y, opacity: 0.9, scale: 1 }}
              animate={{ opacity: 0, scale: 0, y: s.y - 14 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              onAnimationComplete={() => setSparkles(prev => prev.filter(x => x.id !== s.id))}
              style={{
                position: "fixed",
                top: 0, left: 0,
                width: s.size, height: s.size,
                borderRadius: "50%",
                background: s.color,
                boxShadow: `0 0 8px ${s.color}`,
                translateX: "-50%", translateY: "-50%",
                pointerEvents: "none",
                zIndex: 999998,
              }}
              aria-hidden
            />
          ))}

          {/* Main Aurora Star */}
          <motion.div
            style={{
              position: "fixed",
              top: 0, left: 0,
              x: dotX, y: dotY,
              translateX: "-50%", translateY: "-50%",
              pointerEvents: "none",
              zIndex: 999999,
              willChange: "transform",
            }}
            aria-hidden
          >
            <motion.div
              animate={{ rotate: 360, scale: hovering ? 1.4 : 1 }}
              transition={{
                rotate: { duration: 6, repeat: Infinity, ease: "linear" },
                scale: { type: "spring", stiffness: 350, damping: 22 },
              }}
              className="flex items-center justify-center"
              style={{
                width: 24, height: 24,
                filter: hovering
                  ? "drop-shadow(0 0 12px rgba(52,211,153,0.9)) drop-shadow(0 0 20px rgba(167,139,250,0.8))"
                  : "drop-shadow(0 0 8px rgba(167,139,250,0.7))",
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"
                  fill="url(#auroraGrad)"
                />
                <defs>
                  <linearGradient id="auroraGrad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#34d399" />
                    <stop offset="0.5" stopColor="#a78bfa" />
                    <stop offset="1" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
              </svg>
            </motion.div>
          </motion.div>
        </>
      )}

      {/* ── TYPE 4: NEON HALO ── */}
      {effectiveType === "halo" && (
        <motion.div
          style={{
            position: "fixed",
            top: 0, left: 0,
            x: dotX, y: dotY,
            translateX: "-50%", translateY: "-50%",
            pointerEvents: "none",
            zIndex: 999999,
            willChange: "transform",
          }}
          aria-hidden
        >
          {/* Outer Cyan Ring - Clockwise rotation */}
          <motion.div
            animate={{ rotate: 360, scale: hovering ? 1.35 : 1 }}
            transition={{
              rotate: { duration: 5, repeat: Infinity, ease: "linear" },
              scale: { type: "spring", stiffness: 400, damping: 25 },
            }}
            style={{
              width: 32, height: 32,
              borderRadius: "50%",
              border: "2px solid #06b6d4",
              borderTopColor: "transparent",
              boxShadow: "0 0 14px rgba(6,182,212,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Inner Magenta Ring - Counter-clockwise rotation */}
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }}
              style={{
                width: 18, height: 18,
                borderRadius: "50%",
                border: "2px solid #ec4899",
                borderBottomColor: "transparent",
                boxShadow: "0 0 10px rgba(236,72,153,0.6)",
              }}
            />
          </motion.div>
          {/* Center core pulse dot */}
          <div
            style={{
              position: "absolute",
              top: "50%", left: "50%",
              width: 5, height: 5,
              borderRadius: "50%",
              background: hovering ? "#ec4899" : "#06b6d4",
              boxShadow: hovering ? "0 0 12px #ec4899" : "0 0 8px #06b6d4",
              translateX: "-50%", translateY: "-50%",
            }}
          />
        </motion.div>
      )}

      {/* ── TYPE 5: ORBITAL GALAXY ── */}
      {effectiveType === "galaxy" && (
        <motion.div
          style={{
            position: "fixed",
            top: 0, left: 0,
            x: dotX, y: dotY,
            translateX: "-50%", translateY: "-50%",
            pointerEvents: "none",
            zIndex: 999999,
            willChange: "transform",
          }}
          aria-hidden
        >
          {/* Gravity Core Orb */}
          <motion.div
            animate={hovering
              ? { scale: 1.4, background: "#f472b6", boxShadow: "0 0 20px #f472b6" }
              : { scale: 1,   background: "#fbbf24", boxShadow: "0 0 12px #fbbf24" }
            }
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            style={{
              width: 10, height: 10,
              borderRadius: "50%",
            }}
          />

          {/* 3 Satellite Orbs orbiting at 120deg offsets */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: hovering ? 1.2 : 2.8, repeat: Infinity, ease: "linear" }}
            style={{
              position: "absolute",
              top: "50%", left: "50%",
              width: hovering ? 22 : 32,
              height: hovering ? 22 : 32,
              translateX: "-50%", translateY: "-50%",
            }}
          >
            {[0, 120, 240].map((angle, i) => {
              const rad = (angle * Math.PI) / 180;
              const radius = hovering ? 11 : 16;
              const cx = Math.cos(rad) * radius;
              const cy = Math.sin(rad) * radius;
              const colors = ["#fbbf24", "#f472b6", "#a78bfa"];
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    top: `calc(50% + ${cy}px)`,
                    left: `calc(50% + ${cx}px)`,
                    width: 4, height: 4,
                    borderRadius: "50%",
                    background: colors[i],
                    boxShadow: `0 0 8px ${colors[i]}`,
                    transform: "translate(-50%, -50%)",
                  }}
                />
              );
            })}
          </motion.div>
        </motion.div>
      )}

      {/* ── Click Burst Particles for all types ── */}
      <AnimatePresence>
        {bursts.map(b => (
          <BurstParticles
            key={b.id}
            burst={b}
            onDone={() => setBursts(prev => prev.filter(x => x.id !== b.id))}
          />
        ))}
      </AnimatePresence>
    </>
  );
}
