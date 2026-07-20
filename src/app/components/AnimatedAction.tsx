/**
 * AnimatedAction — Download, Upload, Share buttons with phase animations.
 *
 * DownloadButton phases:
 *  idle → bouncing-icon → progress-bar → success-checkmark → green-flash → idle
 *
 * UploadButton phases:
 *  idle → bouncing-icon-up → progress-bar-pulse → cloud-check → particles → idle
 *
 * ShareButton:
 *  idle → 360-spin + 3 dots fly out → scale-settle → idle
 */

import { useState, useCallback, useId } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Download, Upload, Share2, Check, Cloud } from "lucide-react";

type Phase = "idle" | "loading" | "progress" | "success" | "done";

// ─── Shared progress bar ──────────────────────────────────────────────────────

function ProgressBar({ gradient }: { gradient: string }) {
  return (
    <motion.div
      className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-2xl overflow-hidden"
      style={{ background: "rgba(255,255,255,0.1)" }}
    >
      <motion.div
        className="h-full rounded-b-2xl"
        style={{ background: gradient }}
        initial={{ width: "0%" }}
        animate={{ width: "100%" }}
        transition={{ duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94] }}
      />
    </motion.div>
  );
}

// ─── Success particles ────────────────────────────────────────────────────────

function Particles({ color, direction }: { color: string; direction: "down" | "up" }) {
  const sign = direction === "up" ? -1 : 1;
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const angle = (i / 6) * Math.PI * 2;
        return (
          <motion.div
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full pointer-events-none"
            style={{ background: color, left: "50%", top: "50%" }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * 28,
              y: Math.sin(angle) * 18 * sign,
              opacity: 0,
              scale: 0,
            }}
            transition={{ duration: 0.55, delay: i * 0.04, ease: "easeOut" }}
          />
        );
      })}
    </>
  );
}

// ─── DownloadButton ───────────────────────────────────────────────────────────

interface ActionButtonProps {
  onClick: () => void | Promise<void>;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export function DownloadButton({
  onClick,
  label = "Download",
  className = "",
  disabled = false,
}: ActionButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");

  const handleClick = useCallback(async () => {
    if (phase !== "idle" || disabled) return;
    setPhase("loading");
    await new Promise(r => setTimeout(r, 600));
    setPhase("progress");
    await new Promise(r => setTimeout(r, 1300));
    setPhase("success");
    await onClick?.();
    await new Promise(r => setTimeout(r, 700));
    setPhase("done");
    await new Promise(r => setTimeout(r, 400));
    setPhase("idle");
  }, [phase, disabled, onClick]);

  const isActive = phase !== "idle";

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled || isActive}
      whileTap={!isActive ? { scale: 0.97 } : {}}
      whileHover={!isActive ? { scale: 1.02 } : {}}
      className={`relative overflow-hidden flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-semibold transition-colors ${
        phase === "success" || phase === "done"
          ? "bg-emerald-500/25 border border-emerald-500/50"
          : "glass-strong border border-white/15 text-white"
      } ${className}`}
      style={{
        boxShadow: phase === "success"
          ? "0 0 20px rgba(16,185,129,0.4)"
          : undefined,
      }}
    >
      {/* Progress bar */}
      {phase === "progress" && (
        <ProgressBar gradient="linear-gradient(90deg,#a78bfa,#10b981)" />
      )}

      {/* Success particles */}
      {phase === "success" && <Particles color="#10b981" direction="down" />}

      {/* Icon area */}
      <AnimatePresence mode="wait">
        {phase === "success" || phase === "done" ? (
          <motion.div key="check"
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 20 }}>
            <Check size={18} className="text-emerald-400" />
          </motion.div>
        ) : (
          <motion.div key="dl"
            animate={phase === "loading"
              ? { y: [0, 5, 0], transition: { duration: 0.4, repeat: 3 } }
              : {}}
          >
            <Download size={18} />
          </motion.div>
        )}
      </AnimatePresence>

      <span className={phase === "success" || phase === "done" ? "text-emerald-300" : ""}>
        {phase === "success" || phase === "done" ? "Done!" : phase === "progress" ? "Saving…" : label}
      </span>
    </motion.button>
  );
}

// ─── UploadButton ─────────────────────────────────────────────────────────────

export function UploadButton({
  onClick,
  label = "Restore",
  className = "",
  disabled = false,
}: ActionButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");

  const handleClick = useCallback(async () => {
    if (phase !== "idle" || disabled) return;
    setPhase("loading");
    await onClick?.();
    // onClick for upload may open file picker — we just animate then reset
    await new Promise(r => setTimeout(r, 500));
    setPhase("idle");
  }, [phase, disabled, onClick]);

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled || phase !== "idle"}
      whileTap={phase === "idle" ? { scale: 0.97 } : {}}
      whileHover={phase === "idle" ? { scale: 1.02 } : {}}
      className={`relative overflow-hidden flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-semibold text-white glass-strong border border-white/15 transition-colors ${className}`}
    >
      <motion.div
        animate={phase === "loading"
          ? { y: [0, -5, 0], transition: { duration: 0.4, repeat: 3 } }
          : {}}
      >
        <Upload size={18} />
      </motion.div>
      <span>{phase === "loading" ? "Opening…" : label}</span>
    </motion.button>
  );
}

// ─── ShareButton ──────────────────────────────────────────────────────────────

export function ShareButton({
  onClick,
  label = "Share",
  className = "",
  disabled = false,
}: ActionButtonProps) {
  const [spinning, setSpinning] = useState(false);
  const [burst, setBurst]       = useState(false);
  const id = useId();

  const handleClick = useCallback(async () => {
    if (spinning || disabled) return;
    setSpinning(true);
    setBurst(true);
    await onClick?.();
    await new Promise(r => setTimeout(r, 650));
    setSpinning(false);
    setBurst(false);
  }, [spinning, disabled, onClick]);

  // 3 flying dots
  const dots = [
    { angle: -45, color: "#a78bfa" },
    { angle:   0, color: "#f472b6" },
    { angle:  45, color: "#38bdf8" },
  ];

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled || spinning}
      whileTap={!spinning ? { scale: 0.95 } : {}}
      whileHover={!spinning ? { scale: 1.04, boxShadow: "0 0 20px rgba(167,139,250,0.4)" } : {}}
      className={`relative overflow-visible flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-semibold text-white glass-strong border border-white/15 transition-all ${className}`}
    >
      <div className="relative">
        <motion.div
          animate={spinning ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.55, ease: "easeInOut" }}
        >
          <Share2 size={18} />
        </motion.div>

        {/* Flying dots */}
        <AnimatePresence>
          {burst && dots.map((d, i) => {
            const rad  = (d.angle * Math.PI) / 180;
            const dist = 28;
            return (
              <motion.div
                key={`${id}-dot-${i}`}
                className="absolute w-2 h-2 rounded-full"
                style={{ background: d.color, top: "50%", left: "50%", marginTop: -4, marginLeft: -4 }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: Math.cos(rad) * dist, y: Math.sin(rad) * dist, opacity: 0, scale: 0.4 }}
                exit={{}}
                transition={{ duration: 0.5, delay: i * 0.06, ease: "easeOut" }}
              />
            );
          })}
        </AnimatePresence>
      </div>
      <span>{label}</span>
    </motion.button>
  );
}
