/**
 * MagicCard — 3D tilt + cursor-following shine for card components.
 *
 * Effects:
 *  • 3D tilt toward cursor (max 12°) via perspective transform
 *  • Gradient shine follows cursor across the card surface
 *  • Scale 1.02 on hover with spring physics
 *  • Shadow deepens on hover matching tilt direction
 *  • Animated gradient border on hover
 *  • Quick scale-down on tap then spring bounce
 *
 * Respects animationLevel — plain passthrough when "off".
 */

import { useRef, useCallback } from "react";
import { motion } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

interface MagicCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  maxTilt?: number;    // degrees, default 10
  disabled?: boolean;
}

export function MagicCard({
  children,
  className = "",
  onClick,
  maxTilt = 10,
  disabled = false,
}: MagicCardProps) {
  const level      = effectiveAnimLevel();
  const cardRef    = useRef<HTMLDivElement>(null);
  const shineRef   = useRef<HTMLDivElement>(null);
  const rafRef     = useRef<number>(0);
  const isCoarse   = typeof window !== "undefined"
    && window.matchMedia("(pointer: coarse)").matches;

  const tiltOn = level === "high" && !isCoarse && !disabled;

  const onMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!tiltOn || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx   = rect.left + rect.width  / 2;
    const cy   = rect.top  + rect.height / 2;
    const rx   = ((e.clientY - cy) / (rect.height / 2)) * -maxTilt;
    const ry   = ((e.clientX - cx) / (rect.width  / 2)) *  maxTilt;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      cardRef.current.style.transform =
        `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.02)`;
      cardRef.current.style.boxShadow =
        `${ry * -0.5}px ${rx * 0.5}px 28px rgba(0,0,0,0.35)`;

      if (shineRef.current) {
        const glowX = ((e.clientX - rect.left) / rect.width)  * 100;
        const glowY = ((e.clientY - rect.top)  / rect.height) * 100;
        shineRef.current.style.background =
          `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.12) 0%, transparent 65%)`;
        shineRef.current.style.opacity = "1";
      }
    });
  }, [tiltOn, maxTilt]);

  const onLeave = useCallback(() => {
    if (!tiltOn || !cardRef.current) return;
    cardRef.current.style.transition =
      "transform 0.5s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.5s ease";
    cardRef.current.style.transform  = "perspective(900px) rotateX(0) rotateY(0) scale(1)";
    cardRef.current.style.boxShadow  = "";
    setTimeout(() => {
      if (cardRef.current) cardRef.current.style.transition = "";
    }, 500);
    if (shineRef.current) shineRef.current.style.opacity = "0";
  }, [tiltOn]);

  return (
    <motion.div
      ref={cardRef}
      className={`relative overflow-hidden ${className}`}
      onMouseMove={tiltOn ? onMove  : undefined}
      onMouseLeave={tiltOn ? onLeave : undefined}
      onClick={onClick}
      whileTap={level !== "off" ? { scale: 0.97 } : {}}
      style={{ willChange: tiltOn ? "transform" : undefined }}
    >
      {/* Shine overlay (high mode only) */}
      {level === "high" && (
        <div
          ref={shineRef}
          className="absolute inset-0 pointer-events-none z-10 opacity-0 transition-opacity duration-300 rounded-[inherit]"
          aria-hidden
        />
      )}

      {/* Gradient border on hover (balanced + high) */}
      {level !== "off" && (
        <motion.div
          className="absolute inset-0 rounded-[inherit] pointer-events-none"
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          style={{
            padding: "1px",
            background: "linear-gradient(135deg,rgba(167,139,250,0.5),rgba(244,114,182,0.4))",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
            WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
          }}
          aria-hidden
        />
      )}

      <div className="relative z-0">{children}</div>
    </motion.div>
  );
}
