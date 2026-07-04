/**
 * MagicButton — premium press effects for any button.
 *
 * Effects:
 *  • Tap-point ripple wave (exact coordinates)
 *  • Spring bounce: 0.94 → 1.06 → 1.0
 *  • Magnetic cursor follow on desktop hover
 *  • Glow pulse on hover
 *  • Success: green flash + checkmark
 *  • Error: red flash + x-shake
 *  • Loading: shimmer sweep
 *
 * Respects animationLevel — no-ops when "off".
 */

import { useRef, useState, useCallback, useId } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, X } from "lucide-react";
import { effectiveAnimLevel } from "../utils/animationMode";

interface Ripple {
  id: string;
  x: number;
  y: number;
}

interface MagicButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: "default" | "primary" | "danger" | "ghost";
  isLoading?: boolean;
  isSuccess?: boolean;
  isError?: boolean;
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit" | "reset";
  "aria-label"?: string;
}

const VARIANT_STYLES: Record<string, string> = {
  default: "glass text-white border border-white/15",
  primary: "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30",
  danger:  "bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg shadow-red-500/30",
  ghost:   "text-white/80 hover:bg-white/10",
};

export function MagicButton({
  children,
  onClick,
  variant = "default",
  isLoading = false,
  isSuccess = false,
  isError   = false,
  disabled  = false,
  className = "",
  type      = "button",
  "aria-label": ariaLabel,
}: MagicButtonProps) {
  const level    = effectiveAnimLevel();
  const uid      = useId();
  const btnRef   = useRef<HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [mag, setMag]         = useState({ x: 0, y: 0 });
  const shakeX = isError && level !== "off"
    ? { x: [-8, 8, -8, 8, -4, 4, 0] }
    : { x: 0 };

  const addRipple = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (level === "off") return;
    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
    const id   = `${uid}-${Date.now()}`;
    setRipples(prev => [...prev, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 650);
  }, [uid, level]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    addRipple(e);
    onClick?.(e);
  }, [addRipple, onClick]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (level !== "high") return;
    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
    const cx   = rect.left + rect.width  / 2;
    const cy   = rect.top  + rect.height / 2;
    setMag({ x: (e.clientX - cx) * 0.18, y: (e.clientY - cy) * 0.18 });
  }, [level]);

  const handleMouseLeave = useCallback(() => {
    setMag({ x: 0, y: 0 });
  }, []);

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled || isLoading}
      aria-label={ariaLabel}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{
        x:     level !== "off" ? mag.x     : 0,
        scale: level !== "off" ? (isSuccess ? 1.04 : 1) : 1,
        ...(level !== "off" ? shakeX : {}),
      }}
      whileTap={level !== "off" ? { scale: 0.94 } : {}}
      whileHover={level !== "off" ? {
        scale: 1.03,
        boxShadow: variant === "danger"
          ? "0 0 24px rgba(239,68,68,0.5)"
          : "0 0 24px rgba(167,139,250,0.45)",
      } : {}}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={`relative overflow-hidden rounded-2xl px-5 py-3 font-semibold transition-colors
        disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2
        focus:ring-purple-400/40 ${VARIANT_STYLES[variant]} ${className}`}
      style={{ willChange: level !== "off" ? "transform" : undefined }}
    >
      {/* Shimmer loader */}
      {isLoading && level !== "off" && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ x: ["-100%", "200%"] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
          style={{
            background: "linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.18) 50%,transparent 100%)",
            width: "50%",
          }}
        />
      )}

      {/* Success / error flash overlay */}
      <AnimatePresence>
        {isSuccess && level !== "off" && (
          <motion.div key="success"
            initial={{ opacity: 0 }} animate={{ opacity: 0.25 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-emerald-500 pointer-events-none rounded-2xl"
          />
        )}
        {isError && level !== "off" && (
          <motion.div key="error"
            initial={{ opacity: 0 }} animate={{ opacity: 0.2 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-red-500 pointer-events-none rounded-2xl"
          />
        )}
      </AnimatePresence>

      {/* Ripples */}
      {ripples.map(r => (
        <motion.span
          key={r.id}
          className="absolute rounded-full bg-white/30 pointer-events-none"
          style={{ left: r.x, top: r.y, translateX: "-50%", translateY: "-50%" }}
          initial={{ width: 0, height: 0, opacity: 0.7 }}
          animate={{ width: 160, height: 160, opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      ))}

      {/* Content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {isSuccess && level !== "off" ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500 }}>
            <Check size={16} className="text-emerald-300" />
          </motion.span>
        ) : isError && level !== "off" ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
            <X size={16} className="text-red-300" />
          </motion.span>
        ) : null}
        {children}
      </span>
    </motion.button>
  );
}
