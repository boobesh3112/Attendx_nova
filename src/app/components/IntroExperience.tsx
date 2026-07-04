import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useAnimationControls } from "motion/react";

interface IntroExperienceProps {
  /** Called when the "Go →" cinematic transition completes */
  onComplete: () => void;
  /** If true, shows the intro as a post-login welcome (greets user by name) */
  postLogin?: boolean;
}

// Words relevant to ClassRep's purpose — cycle before settling on the username
const APP_WORDS = [
  "Present",
  "Organized",
  "In Charge",
  "On Track",
  "Leading",
];

// ─── Split-text blur reveal ───────────────────────────────────────────────────

function SplitTextReveal({
  text,
  delay = 0,
  className = "",
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={className} aria-label={text}>
      {text.split("").map((char, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 36, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{
            delay: delay + i * 0.04,
            duration: 0.52,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
          className={`inline-block${char === " " ? " w-2.5" : ""}`}
          style={{ willChange: "transform, opacity, filter" }}
        >
          {char === " " ? " " : char}
        </motion.span>
      ))}
    </span>
  );
}

// ─── Shiny animated gradient text ────────────────────────────────────────────

function ShinyName({
  text,
  delay = 0,
}: {
  text: string;
  delay?: number;
}) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.82, filter: "blur(18px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ delay, duration: 0.75, ease: [0.34, 1.56, 0.64, 1] }}
      className="inline-block relative"
      style={{ willChange: "transform, opacity, filter" }}
    >
      <span
        style={{
          backgroundImage:
            "linear-gradient(135deg, #c4b5fd 0%, #f9a8d4 30%, #7dd3fc 60%, #c4b5fd 100%)",
          backgroundSize: "300% 100%",
          animation: "introShinyMove 2.8s linear infinite",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        {text}
      </span>
    </motion.span>
  );
}

// ─── Word rotator — cycles APP_WORDS then settles on the real name ────────────

function WordRotator({
  words,
  finalText,
  startDelay,
  onDone,
}: {
  words: string[];
  finalText: string;
  startDelay: number;
  onDone: () => void;
}) {
  const [idx, setIdx] = useState(-1);
  const [showFinal, setShowFinal] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setIdx(0), startDelay * 1000);
    return () => clearTimeout(t);
  }, [startDelay]);

  useEffect(() => {
    if (idx < 0) return;
    if (idx < words.length) {
      const t = setTimeout(() => setIdx((i) => i + 1), 480);
      return () => clearTimeout(t);
    }
    if (!doneRef.current) {
      doneRef.current = true;
      setShowFinal(true);
      const t = setTimeout(onDone, 800);
      return () => clearTimeout(t);
    }
  }, [idx, words.length, onDone]);

  const word = idx >= 0 && idx < words.length ? words[idx] : null;

  return (
    <span className="relative inline-flex items-center justify-center" style={{ minWidth: "clamp(180px, 50vw, 380px)" }}>
      <AnimatePresence mode="wait">
        {word && !showFinal && (
          <motion.span
            key={word}
            initial={{ opacity: 0, y: -18, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 18, filter: "blur(6px)" }}
            transition={{ duration: 0.22 }}
            className="absolute text-white/75 tracking-wide"
            style={{ willChange: "transform, opacity, filter" }}
          >
            {word}
          </motion.span>
        )}
        {showFinal && (
          <motion.span
            key="final"
            initial={{ opacity: 0, scale: 0.78, filter: "blur(14px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.65, ease: [0.34, 1.56, 0.64, 1] }}
            className="absolute"
          >
            <ShinyName text={finalText} />
          </motion.span>
        )}
        {!word && !showFinal && (
          <span className="opacity-0 select-none" aria-hidden>·</span>
        )}
      </AnimatePresence>
    </span>
  );
}

// ─── "Go →" button ────────────────────────────────────────────────────────────

function GoButton({ onClick }: { onClick: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      onClick={onClick}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.94 }}
      className="relative overflow-hidden"
      style={{
        padding: "13px 38px",
        borderRadius: "999px",
        background: "rgba(255,255,255,0.07)",
        backdropFilter: "blur(16px)",
        border: "1.5px solid rgba(255,255,255,0.14)",
        cursor: "pointer",
        outline: "none",
        willChange: "transform",
      }}
      aria-label="Continue"
    >
      {/* Glow */}
      <motion.div
        className="absolute inset-0 rounded-full pointer-events-none"
        animate={{ opacity: hovered ? 0.55 : 0 }}
        transition={{ duration: 0.28 }}
        style={{
          background: "radial-gradient(circle, rgba(167,139,250,0.45) 0%, transparent 70%)",
          filter: "blur(10px)",
        }}
      />
      {/* Shine on hover */}
      {hovered && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          initial={{ x: "-100%", skewX: "-18deg" }}
          animate={{ x: "300%" }}
          transition={{ duration: 0.55, ease: "easeInOut" }}
          style={{
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)",
            width: "55%",
          }}
        />
      )}
      <span
        className="relative z-10 tracking-widest"
        style={{
          fontSize: "0.95rem",
          fontWeight: 600,
          background: "linear-gradient(135deg, #e2d9f3 0%, #f9a8d4 50%, #bae6fd 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          letterSpacing: "0.22em",
        }}
      >
        Go →
      </span>
    </motion.button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function IntroExperience({ onComplete, postLogin = false }: IntroExperienceProps) {
  const [phase, setPhase] = useState(0);
  // 0 = mount, 1 = "Let's Begin" reveal, 2 = word rotator, 3 = float hero, 4 = exit zoom
  const [rotatingDone, setRotatingDone] = useState(false);
  const [exiting, setExiting] = useState(false);
  const floatCtrl = useAnimationControls();
  const exitCtrl = useAnimationControls();

  const userName: string = (() => {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      return (u.name as string)?.split(" ")[0] || "Rep";
    } catch {
      return "Rep";
    }
  })();

  // greeting prefix changes post-login
  const headline = postLogin ? `Welcome back,` : `Let's Begin`;
  const subline = postLogin ? `${userName}` : userName;

  useEffect(() => {
    const t = setTimeout(() => setPhase(1), 250);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase === 1) {
      const t = setTimeout(() => setPhase(2), 1800);
      return () => clearTimeout(t);
    }
  }, [phase]);

  useEffect(() => {
    if (rotatingDone) setPhase(3);
  }, [rotatingDone]);

  useEffect(() => {
    if (phase === 3) {
      floatCtrl.start({
        y: [0, -14, 0],
        transition: { duration: 3.4, ease: "easeInOut", repeat: Infinity },
      });
    }
  }, [phase, floatCtrl]);

  const handleGo = useCallback(async () => {
    if (exiting) return;
    setExiting(true);
    setPhase(4);
    floatCtrl.stop();

    await exitCtrl.start({
      scale: [1, 1.6, 4, 10, 24],
      opacity: [1, 1, 0.85, 0.4, 0],
      filter: ["blur(0px)", "blur(1px)", "blur(4px)", "blur(10px)", "blur(22px)"],
      transition: { duration: 1.15, ease: [0.4, 0, 1, 1] },
    });

    onComplete();
  }, [exiting, floatCtrl, exitCtrl, onComplete]);

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden flex items-center justify-center"
      style={{
        background:
          "radial-gradient(ellipse at 28% 38%, rgba(139,92,246,0.38) 0%, transparent 58%)," +
          "radial-gradient(ellipse at 72% 62%, rgba(236,72,153,0.26) 0%, transparent 54%)," +
          "linear-gradient(135deg,#0f0a1e 0%,#1a0a2e 42%,#0d1b3e 100%)",
      }}
    >
      {/* Ambient particles */}
      {!prefersReduced &&
        Array.from({ length: 16 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full pointer-events-none"
            style={{
              width: 2 + Math.random() * 5,
              height: 2 + Math.random() * 5,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              background: `rgba(${i % 2 === 0 ? "167,139,250" : "244,114,182"},${0.12 + Math.random() * 0.3})`,
              willChange: "transform, opacity",
            }}
            animate={{
              y: [0, -(55 + Math.random() * 55), 0],
              x: [0, (Math.random() - 0.5) * 36, 0],
              opacity: [0.15, 0.65, 0.15],
            }}
            transition={{
              duration: 7 + Math.random() * 8,
              delay: Math.random() * 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}

      {/* Radial glow centre */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(circle at 50% 50%, rgba(139,92,246,0.07) 0%, transparent 68%)",
        }}
      />

      {/* Content */}
      <AnimatePresence>
        {phase >= 1 && (
          <motion.div
            animate={phase === 3 ? floatCtrl : phase === 4 ? exitCtrl : undefined}
            className="relative z-10 text-center flex flex-col items-center gap-5 px-6"
            style={{ willChange: "transform, opacity, filter" }}
          >
            {/* Headline */}
            <div className="overflow-visible">
              <div
                className="text-white/80 tracking-widest uppercase"
                style={{ fontSize: "clamp(0.7rem, 2.5vw, 0.85rem)", letterSpacing: "0.32em" }}
              >
                <SplitTextReveal text={headline} delay={0.1} />
              </div>
            </div>

            {/* Rotating words → username */}
            <AnimatePresence>
              {phase >= 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="relative flex items-center justify-center"
                  style={{
                    height: "clamp(3.5rem, 10vw, 6rem)",
                    fontSize: "clamp(2.2rem, 7vw, 4.5rem)",
                    fontWeight: 700,
                    lineHeight: 1.1,
                  }}
                >
                  <WordRotator
                    words={APP_WORDS}
                    finalText={subline}
                    startDelay={0.05}
                    onDone={() => setRotatingDone(true)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* "Together." — phase 3 */}
            <AnimatePresence>
              {phase >= 3 && (
                <motion.div
                  initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ delay: 0.25, duration: 0.65 }}
                  className="text-white/45 uppercase tracking-widest"
                  style={{ fontSize: "clamp(0.65rem, 2vw, 0.8rem)", letterSpacing: "0.42em" }}
                >
                  Together.
                </motion.div>
              )}
            </AnimatePresence>

            {/* Go → button */}
            <AnimatePresence>
              {phase >= 3 && !exiting && (
                <motion.div
                  initial={{ opacity: 0, y: 28, scale: 0.82 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88 }}
                  transition={{ delay: 0.5, duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }}
                  className="mt-6"
                >
                  <GoButton onClick={handleGo} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Black fade-out overlay during exit */}
      <AnimatePresence>
        {phase === 4 && (
          <motion.div
            className="absolute inset-0 bg-black pointer-events-none z-20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.75, duration: 0.5 }}
          />
        )}
      </AnimatePresence>

      <style>{`
        @keyframes introShinyMove {
          0%   { background-position: 0%   50%; }
          100% { background-position: 300% 50%; }
        }
      `}</style>
    </div>
  );
}
