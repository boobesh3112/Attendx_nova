/**
 * CustomCursor — Glowing dot trail cursor for desktop.
 *
 * • Hides the native OS cursor on desktop
 * • Main dot: 12 px glowing purple circle, follows cursor instantly
 * • Trail: 8 smaller dots, each lagging behind with increasing spring delay
 * • On hover over <button> / <a> / [data-cursor="pointer"]: main dot expands
 *   to a 40 px hollow ring
 * • On click: small burst particle effect at cursor position
 * • Fully disabled on touch devices (pointer: coarse)
 * • Respects animationLevel — disabled when set to "off"
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

const TRAIL_COUNT = 8;
const GLOW_COLOR  = "rgba(167,139,250,0.85)";
const RING_COLOR  = "rgba(167,139,250,0.45)";

interface Burst {
  id: number;
  x: number;
  y: number;
}

// Detect interactive element
function isInteractive(el: Element | null): boolean {
  if (!el) return false;
  let node: Element | null = el;
  while (node) {
    const tag  = node.tagName.toLowerCase();
    const role = node.getAttribute("role");
    const cur  = node.getAttribute("data-cursor");
    if (cur === "pointer" || tag === "a" || tag === "button" ||
        role === "button" || role === "link") return true;
    node = node.parentElement;
  }
  return false;
}

// ─── Trail dot ────────────────────────────────────────────────────────────────

function TrailDot({
  x,
  y,
  index,
}: {
  x: number;
  y: number;
  index: number;
}) {
  // Each successive dot has more spring damping → longer lag
  const stiffness = Math.max(80, 180 - index * 14);
  const damping   = Math.max(12, 20 - index * 0.5);

  const springX = useSpring(x, { stiffness, damping });
  const springY = useSpring(y, { stiffness, damping });

  // Sync spring targets whenever position prop changes
  useEffect(() => { springX.set(x); }, [x, springX]);
  useEffect(() => { springY.set(y); }, [y, springY]);

  const size    = Math.max(3, 10 - index * 0.9);
  const opacity = Math.max(0.08, 0.7 - index * 0.08);

  return (
    <motion.div
      style={{
        position: "fixed",
        top:  0,
        left: 0,
        x:    springX,
        y:    springY,
        width:  size,
        height: size,
        borderRadius: "50%",
        background: GLOW_COLOR,
        opacity,
        translateX: "-50%",
        translateY: "-50%",
        pointerEvents: "none",
        zIndex: 9997,
        willChange: "transform",
        filter: `blur(${Math.min(2, index * 0.25)}px)`,
      }}
      aria-hidden
    />
  );
}

// ─── Burst particles ──────────────────────────────────────────────────────────

function BurstParticles({ burst, onDone }: { burst: Burst; onDone: () => void }) {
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
              translateX: "-50%",
              translateY: "-50%",
              pointerEvents: "none",
              zIndex: 9996,
            }}
            aria-hidden
          />
        );
      })}
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function CustomCursor() {
  const level    = effectiveAnimLevel();
  const isCoarse = typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches;

  const [pos,     setPos]     = useState({ x: -200, y: -200 });
  const [hovering, setHovering] = useState(false);
  const [active,  setActive]  = useState(false);
  const [bursts,  setBursts]  = useState<Burst[]>([]);
  const burstId = useRef(0);

  // Main dot springs
  const dotX = useSpring(-200, { stiffness: 500, damping: 28 });
  const dotY = useSpring(-200, { stiffness: 500, damping: 28 });

  const onMove = useCallback((e: MouseEvent) => {
    setPos({ x: e.clientX, y: e.clientY });
    dotX.set(e.clientX);
    dotY.set(e.clientY);
    setHovering(isInteractive(e.target as Element));
  }, [dotX, dotY]);

  const onClick = useCallback((e: MouseEvent) => {
    setBursts(prev => [...prev, { id: ++burstId.current, x: e.clientX, y: e.clientY }]);
  }, []);

  useEffect(() => {
    if (level === "off" || isCoarse) return;
    setActive(true);
    document.documentElement.style.cursor = "none";
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("click", onClick, { passive: true });
    return () => {
      document.documentElement.style.cursor = "";
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("click", onClick);
      setActive(false);
    };
  }, [level, isCoarse, onMove, onClick]);

  if (!active || level === "off" || isCoarse) return null;

  return (
    <>
      {/* Trail dots — rendered behind main dot */}
      {Array.from({ length: TRAIL_COUNT }, (_, i) => (
        <TrailDot key={i} index={i + 1} x={pos.x} y={pos.y} />
      ))}

      {/* Main dot / ring */}
      <motion.div
        style={{
          position: "fixed",
          top: 0, left: 0,
          x: dotX,
          y: dotY,
          translateX: "-50%",
          translateY: "-50%",
          pointerEvents: "none",
          zIndex: 9998,
          willChange: "transform",
        }}
        aria-hidden
      >
        <motion.div
          animate={hovering
            ? { width: 40, height: 40, background: "rgba(0,0,0,0)", border: `2px solid ${RING_COLOR}`,
                boxShadow: `0 0 16px ${RING_COLOR}, 0 0 32px ${RING_COLOR}` }
            : { width: 12, height: 12, background: GLOW_COLOR,   border: "2px solid rgba(0,0,0,0)",
                boxShadow: `0 0 10px ${GLOW_COLOR}, 0 0 20px rgba(167,139,250,0.45)` }
          }
          transition={{ type: "spring", stiffness: 400, damping: 26 }}
          style={{ borderRadius: "50%" }}
        />
      </motion.div>

      {/* Burst particles on click */}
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
