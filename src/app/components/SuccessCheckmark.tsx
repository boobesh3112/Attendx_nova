/**
 * SuccessCheckmark — reusable animated success overlay.
 *
 * Usage: mount when a success event fires; it auto-dismisses after ~1.8s.
 *  <SuccessCheckmark show={done} onDone={() => setDone(false)} message="Saved!" />
 *
 * Animation sequence:
 *  1. Circle draws (stroke-dashoffset 0 → full circumference)
 *  2. Tick draws simultaneously
 *  3. Scale bounce (0.6 → 1.12 → 1.0)
 *  4. Outer glow pulses once
 *  5. Whole thing fades out + scales down after `displayMs`
 */

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

interface SuccessCheckmarkProps {
  show: boolean;
  /** Called after fade-out completes */
  onDone?: () => void;
  /** Optional label shown below the circle */
  message?: string;
  /** How long to show the success state before fading (ms, default 1600) */
  displayMs?: number;
  /** Circle size px (default 72) */
  size?: number;
  /** z-index (default 500) */
  zIndex?: number;
  /** If true renders inline, not as fixed overlay */
  inline?: boolean;
}

const C = 72; // circumference ≈ 2π * r (r ≈ 11.5 for size 72 → viewBox 24, r = 9)

export function SuccessCheckmark({
  show,
  onDone,
  message = "Done!",
  displayMs = 1600,
  size = 72,
  zIndex = 500,
  inline = false,
}: SuccessCheckmarkProps) {
  const level   = effectiveAnimLevel();
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!show) return;
    timerRef.current = setTimeout(() => onDone?.(), displayMs + 450);
    return () => clearTimeout(timerRef.current);
  }, [show, displayMs, onDone]);

  const dur = level === "off" ? 0 : level === "balanced" ? 0.35 : 0.55;

  const content = (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.55 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.75 }}
          transition={{
            enter: { type: "spring", stiffness: 400, damping: 22 },
            exit:  { duration: 0.3, ease: "easeIn", delay: displayMs / 1000 },
          }}
          className="flex flex-col items-center gap-3 pointer-events-none"
          aria-live="polite"
          aria-label={message}
        >
          {/* Glow ring */}
          <motion.div
            className="absolute rounded-full"
            animate={level !== "off" ? { opacity: [0, 0.5, 0], scale: [0.9, 1.35, 1.35] } : {}}
            transition={{ duration: 0.9, delay: 0.1 }}
            style={{
              width: size + 24,
              height: size + 24,
              background: "radial-gradient(circle, rgba(16,185,129,0.5) 0%, transparent 70%)",
              filter: "blur(6px)",
            }}
          />

          {/* SVG circle + tick */}
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            style={{ filter: level !== "off" ? "drop-shadow(0 0 8px rgba(16,185,129,0.7))" : "none" }}
          >
            {/* Track */}
            <circle cx="12" cy="12" r="9" stroke="rgba(16,185,129,0.2)" strokeWidth="1.5" />

            {/* Animated circle */}
            <motion.circle
              cx="12" cy="12" r="9"
              stroke="#10b981"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="rgba(16,185,129,0.12)"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: dur, ease: "easeOut", delay: 0.05 }}
              style={{ transformOrigin: "12px 12px", transform: "rotate(-90deg)" }}
            />

            {/* Tick */}
            <motion.path
              d="M7.5 12l3 3 5-5.5"
              stroke="#10b981"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: dur * 0.8, ease: "easeOut", delay: dur * 0.4 }}
            />
          </svg>

          {message && (
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: dur * 0.6 }}
              className="text-emerald-300 font-semibold text-sm"
            >
              {message}
            </motion.span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (inline) return content;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {content}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Convenience hook — returns [showSuccess, triggerSuccess].
 * triggerSuccess() shows the checkmark and calls an optional callback after it fades.
 */
export function useSuccessCheckmark(onDone?: () => void) {
  const [show, setShow] = useState(false);
  const trigger = (cb?: () => void) => {
    setShow(true);
    setTimeout(() => { setShow(false); (cb ?? onDone)?.(); }, 2100);
  };
  return [show, trigger] as const;
}
