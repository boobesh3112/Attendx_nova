import { getAnimLevel } from "../utils/animationMode";
/**
 * CinematicIntro — "Step Into ATTENDX"
 * The first thing users see. 3–5 seconds of premium cinematic reveal.
 *
 * 6 phases:
 *  0 → Dark ambient reveal
 *  1 → "Step Into" split-text + ATTENDX 3D emergence
 *  2 → Text effect showcase + rotating taglines
 *  3 → Energy build-up (stronger glow, particles converge)
 *  4 → Portal transition (ATTENDX zooms to fill screen)
 *  5 → Fade to dark → hand off to IntroExperience
 *
 * Respects animationLevel from localStorage:
 *  "off"      → static logo, simple 1.5 s fade, done
 *  "balanced" → aurora, gradient, taglines, simple fade exit
 *  "high"     → full 3-D, particles, light-rays, cursor parallax, portal
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useAnimationControls } from "motion/react";

// ─── Helpers ──────────────────────────────────────────────────────────────────


// Aurora palette
const A = {
  mint:   "#40ffaa",
  blue:   "#4079ff",
  violet: "#8b5cf6",
  pink:   "#ff6ec7",
} as const;

const TAGLINES = [
  "Smart Attendance",
  "Student Management",
  "AI Assistant",
  "Real-Time Analytics",
  "Connected Campus",
  "Seamless Experience",
  "Premium Experience",
];

// Phase start times (ms) per animation level
const PHASE_T: Record<string, number[]> = {
  //           p0  p1    p2    p3    p4   done
  high:      [  0, 350, 1900, 3300, 4100, 5100 ],
  balanced:  [  0, 250, 1700, 2900, 3400, 4100 ],
  off:       [  0,   0,    0,    0,  600, 1400 ],
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Character-by-character blur → clear reveal */
function SplitReveal({
  text,
  startDelay,
  className = "",
}: {
  text: string;
  startDelay: number;
  className?: string;
}) {
  return (
    <span aria-label={text} className={className}>
      {text.split("").map((ch, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{
            delay: startDelay + i * 0.048,
            duration: 0.5,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
          className={`inline-block${ch === " " ? " w-2" : ""}`}
          style={{ willChange: "transform, opacity, filter" }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

/** Smoothly cycles through taglines */
function TaglineRotator({ active }: { active: boolean }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % TAGLINES.length), 700);
    return () => clearInterval(t);
  }, [active]);

  return (
    <div className="relative h-7 flex items-center justify-center overflow-visible">
      <AnimatePresence mode="wait">
        {active && (
          <motion.span
            key={TAGLINES[idx]}
            initial={{ opacity: 0, y: -14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            transition={{ duration: 0.28 }}
            className="absolute whitespace-nowrap"
            style={{
              fontSize: "clamp(0.62rem, 1.8vw, 0.9rem)",
              letterSpacing: "0.36em",
              color: "rgba(255,255,255,0.55)",
              textTransform: "uppercase",
              willChange: "transform, opacity, filter",
            }}
          >
            {TAGLINES[idx]}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Animated aurora background (balanced + high) */
function Aurora({ phase }: { phase: number }) {
  const intense = phase >= 3;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Slow-drift gradient blob */}
      <motion.div
        className="absolute pointer-events-none"
        style={{
          inset: "-60%",
          background: [
            `radial-gradient(ellipse 80% 55% at 30% 38%, rgba(64,255,170,${intense ? 0.18 : 0.1}) 0%, transparent 60%)`,
            `radial-gradient(ellipse 60% 75% at 72% 58%, rgba(64,121,255,${intense ? 0.16 : 0.09}) 0%, transparent 55%)`,
            `radial-gradient(ellipse 65% 50% at 50% 32%, rgba(139,92,246,${intense ? 0.22 : 0.14}) 0%, transparent 50%)`,
            `radial-gradient(ellipse 50% 65% at 62% 68%, rgba(255,110,199,${intense ? 0.14 : 0.08}) 0%, transparent 45%)`,
          ].join(","),
        }}
        animate={{
          x: [0, 40, -25, 15, 0],
          y: [0, -25, 35, -12, 0],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Center glow pulse */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, rgba(139,92,246,0.1) 0%, transparent 65%)`,
        }}
        animate={{ opacity: intense ? [0.6, 1.3, 0.6] : [0.35, 0.7, 0.35] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

/** Drifting ambient particles */
function Particles({
  count,
  converging,
}: {
  count: number;
  converging: boolean;
}) {
  const pts = useRef(
    Array.from({ length: count }, (_, i) => {
      const palette = [A.mint, A.blue, A.violet, A.pink];
      return {
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 1.5 + Math.random() * 4,
        color: palette[i % palette.length],
        dur: 7 + Math.random() * 9,
        del: Math.random() * 5,
        dx: (Math.random() - 0.5) * 38,
        dy: -(30 + Math.random() * 50),
      };
    })
  ).current;

  return (
    <>
      {pts.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            willChange: "transform, opacity",
          }}
          animate={
            converging
              ? {
                  x: `${(50 - p.left) * 0.65}vw`,
                  y: `${(50 - p.top) * 0.65}vh`,
                  opacity: [0.5, 0.9, 0],
                  scale: [1, 2, 0],
                }
              : {
                  y: [0, p.dy, 0],
                  x: [0, p.dx, 0],
                  opacity: [0.15, 0.55, 0.15],
                }
          }
          transition={
            converging
              ? { duration: 1.1, ease: [0.4, 0, 1, 1] }
              : { duration: p.dur, delay: p.del, repeat: Infinity, ease: "easeInOut" }
          }
        />
      ))}
    </>
  );
}

/** SVG light rays rotating from centre (high only) */
function LightRays({ bright }: { bright: boolean }) {
  const N = 10;
  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
      <motion.svg
        viewBox="-100 -100 200 200"
        style={{ position: "absolute", width: "200%", height: "200%" }}
        animate={{ rotate: 360 }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
      >
        {Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2;
          return (
            <motion.line
              key={i}
              x1={0} y1={0}
              x2={Math.cos(a) * 100}
              y2={Math.sin(a) * 100}
              stroke={`rgba(139,92,246,${bright ? 0.25 : 0.1})`}
              strokeWidth={0.4}
              strokeLinecap="round"
              animate={{ opacity: [0.2, 0.55, 0.2] }}
              transition={{ duration: 2.2, delay: i * 0.22, repeat: Infinity }}
            />
          );
        })}
      </motion.svg>
    </div>
  );
}

/** The ATTENDX wordmark with all premium text effects */
function AttendxWordmark({
  visible,
  phase,
  animLevel,
  mouseOffset,
}: {
  visible: boolean;
  phase: number;
  animLevel: "off" | "balanced" | "high";
  mouseOffset: { x: number; y: number };
}) {
  const isHigh = animLevel === "high";
  const isBal = animLevel === "balanced" || isHigh;

  const glowCtrl = useAnimationControls();
  // Kick off glow breathing once ATTENDX is visible
  useEffect(() => {
    if (!visible || !isBal) return;
    glowCtrl.start({
      opacity: [0.6, 1, 0.6],
      scale: [1, 1.03, 1],
      transition: { duration: 2.8, repeat: Infinity, ease: "easeInOut" },
    });
  }, [visible, isBal, glowCtrl]);

  // Intensify glow in phase 3
  useEffect(() => {
    if (phase < 3 || !isBal) return;
    glowCtrl.stop();
    glowCtrl.start({
      opacity: [1, 1, 1],
      scale: [1, 1.04, 1],
      filter: [
        "drop-shadow(0 0 40px rgba(139,92,246,0.7))",
        "drop-shadow(0 0 90px rgba(139,92,246,1)) drop-shadow(0 0 50px rgba(64,255,170,0.7))",
        "drop-shadow(0 0 40px rgba(139,92,246,0.7))",
      ],
      transition: { duration: 0.7, ease: "easeInOut", repeat: Infinity },
    });
  }, [phase, isBal, glowCtrl]);

  const textSize = "clamp(3.2rem, 14vw, 11rem)";
  const gradientCss =
    "linear-gradient(135deg, #40ffaa 0%, #4079ff 22%, #8b5cf6 50%, #ff6ec7 75%, #40ffaa 100%)";

  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.75, filter: "blur(24px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ delay: 0.6, duration: 0.95, ease: [0.34, 1.56, 0.64, 1] }}
      // Cursor parallax container (high only)
      style={
        isHigh
          ? {
              transform: `perspective(1100px) rotateX(${mouseOffset.y * -0.006}deg) rotateY(${mouseOffset.x * 0.006}deg)`,
              transition: "transform 0.18s ease-out",
              willChange: "transform",
            }
          : {}
      }
      className="relative select-none"
    >
      {/* Bloom layer behind text (high) */}
      {isHigh && (
        <motion.div
          animate={glowCtrl}
          className="absolute inset-0 pointer-events-none"
          style={{
            fontSize: textSize,
            fontWeight: 900,
            fontFamily: "'Orbitron', 'Space Grotesk', monospace",
            lineHeight: 1,
            backgroundImage: gradientCss,
            backgroundSize: "300% 100%",
            animation: "attendxFlow 3.2s linear infinite",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            filter: "blur(28px)",
            opacity: 0.45,
            userSelect: "none",
          }}
          aria-hidden
        >
          ATTENDX
        </motion.div>
      )}

      {/* Main gradient text */}
      <motion.div
        animate={isBal ? glowCtrl : undefined}
        className="relative"
        style={{
          fontSize: textSize,
          fontWeight: 900,
          fontFamily: "'Orbitron', 'Space Grotesk', monospace",
          lineHeight: 1,
          backgroundImage: gradientCss,
          backgroundSize: "300% 100%",
          animation: animLevel !== "off" ? "attendxFlow 3.2s linear infinite" : undefined,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          // Chromatic depth shadow (high)
          filter: isHigh
            ? `drop-shadow(3px 0 0 rgba(64,255,170,0.35)) drop-shadow(-3px 0 0 rgba(64,121,255,0.35)) drop-shadow(0 0 40px rgba(139,92,246,0.5))`
            : isBal
            ? `drop-shadow(0 0 28px rgba(139,92,246,0.45))`
            : undefined,
        }}
      >
        ATTENDX
      </motion.div>

      {/* Metallic shine sweep — loops */}
      {isBal && (
        <motion.div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ borderRadius: 4 }}
          aria-hidden
        >
          <motion.div
            initial={{ x: "-100%", skewX: "-16deg" }}
            animate={{ x: "420%" }}
            transition={{
              delay: 0.9,
              duration: 1.4,
              ease: "easeInOut",
              repeat: Infinity,
              repeatDelay: 2.8,
            }}
            style={{
              position: "absolute",
              inset: 0,
              width: "28%",
              background:
                "linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent)",
            }}
          />
        </motion.div>
      )}

      {/* Glass reflection stripe (high) */}
      {isHigh && (
        <div
          className="absolute inset-x-0 pointer-events-none"
          style={{
            top: "50%",
            height: "2px",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)",
            filter: "blur(1px)",
          }}
          aria-hidden
        />
      )}
    </motion.div>
  );
}

// ─── Portal exit wrapper ──────────────────────────────────────────────────────

interface PortalWrapProps {
  children: React.ReactNode;
  controls: ReturnType<typeof useAnimationControls>;
  active: boolean;
}
function PortalWrap({ children, controls, active }: PortalWrapProps) {
  return (
    <motion.div
      animate={active ? controls : undefined}
      className="relative z-10 flex flex-col items-center gap-3 text-center select-none"
      style={{ willChange: "transform, opacity, filter" }}
    >
      {children}
    </motion.div>
  );
}

// ─── OFF-mode minimal screen ──────────────────────────────────────────────────

function MinimalScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1600);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4"
      style={{ background: "#0f0a1e" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      <p
        className="text-white/50 uppercase tracking-widest"
        style={{ fontSize: "0.75rem", letterSpacing: "0.4em" }}
      >
        Step Into
      </p>
      <p
        className="font-black leading-none text-white"
        style={{
          fontSize: "clamp(3rem, 12vw, 9rem)",
          fontFamily: "'Orbitron', 'Space Grotesk', monospace",
          letterSpacing: "0.05em",
        }}
      >
        ATTENDX
      </p>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function CinematicIntro({ onComplete }: { onComplete: () => void }) {
  const animLevel = getAnimLevel();
  const [phase, setPhase] = useState(0);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const portalCtrl = useAnimationControls();
  const overlayCtrl = useAnimationControls();
  const doneRef = useRef(false);

  const finish = useCallback(async () => {
    if (doneRef.current) return;
    doneRef.current = true;

    // Portal zoom then fade overlay
    if (animLevel !== "off") {
      await portalCtrl.start({
        scale: [1, 1.8, 5, 14],
        opacity: [1, 1, 0.7, 0],
        filter: ["blur(0px)", "blur(0px)", "blur(5px)", "blur(22px)"],
        transition: { duration: 1.05, ease: [0.4, 0, 1, 1] },
      });
    }
    await overlayCtrl.start({ opacity: 1, transition: { duration: 0.3 } });
    onComplete();
  }, [animLevel, portalCtrl, overlayCtrl, onComplete]);

  // Phase progression
  useEffect(() => {
    const T = PHASE_T[animLevel];
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => setPhase(1), T[1]));
    timers.push(setTimeout(() => setPhase(2), T[2]));
    timers.push(setTimeout(() => setPhase(3), T[3]));
    timers.push(setTimeout(() => setPhase(4), T[4]));
    timers.push(setTimeout(finish, T[5]));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cursor parallax (high only)
  useEffect(() => {
    if (animLevel !== "high") return;
    const onMove = (e: MouseEvent) => {
      setMouseOffset({
        x: e.clientX - window.innerWidth / 2,
        y: e.clientY - window.innerHeight / 2,
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [animLevel]);

  if (animLevel === "off") {
    return <MinimalScreen onDone={onComplete} />;
  }

  const isHigh = animLevel === "high";
  const isBal = true; // balanced or high

  return (
    <div
      className="fixed inset-0 z-[200] overflow-hidden flex items-center justify-center"
      style={{ background: "#000" }}
    >
      {/* ── Aurora background ── */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase >= 1 ? 1 : 0 }}
        transition={{ duration: 1.1 }}
      >
        {isBal && <Aurora phase={phase} />}
      </motion.div>

      {/* ── Particles (high) ── */}
      {isHigh && (
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 1 ? 1 : 0 }}
          transition={{ duration: 0.9, delay: 0.4 }}
        >
          <Particles count={32} converging={phase >= 4} />
        </motion.div>
      )}

      {/* ── Light rays (high) ── */}
      {isHigh && (
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 1 ? 1 : 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <LightRays bright={phase >= 3} />
        </motion.div>
      )}

      {/* ── Main portal wrapper ── */}
      <PortalWrap controls={portalCtrl} active={phase >= 4}>
        {/* "Step Into" */}
        <AnimatePresence>
          {phase >= 1 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-white/70 uppercase"
              style={{
                fontSize: "clamp(0.65rem, 2vw, 0.88rem)",
                letterSpacing: "0.42em",
              }}
            >
              <SplitReveal text="Step Into" startDelay={0.08} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ATTENDX wordmark */}
        <AttendxWordmark
          visible={phase >= 1}
          phase={phase}
          animLevel={animLevel}
          mouseOffset={mouseOffset}
        />

        {/* Taglines */}
        <TaglineRotator active={phase >= 2} />
      </PortalWrap>

      {/* ── Dark exit overlay ── */}
      <motion.div
        className="absolute inset-0 pointer-events-none z-30"
        style={{ background: "#0f0a1e" }}
        initial={{ opacity: 0 }}
        animate={overlayCtrl}
      />

      {/* ── Keyframes ── */}
      <style>{`
        @keyframes attendxFlow {
          0%   { background-position: 0%   50%; }
          100% { background-position: 300% 50%; }
        }
      `}</style>
    </div>
  );
}
