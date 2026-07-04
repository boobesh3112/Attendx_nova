import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
/**
 * TiltCard — 3-D perspective tilt on hover + optional glow follow.
 * Degrades gracefully on touch devices and lower animation modes.
 */

import { useRef, useCallback } from "react";

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  maxTilt?: number;     // degrees, default 8
  glowColor?: string;   // rgba or hex
  scale?: number;       // hover scale, default 1.02
  perspective?: number; // px, default 900
}


export function TiltCard({
  children,
  className = "",
  style,
  maxTilt = 8,
  glowColor = "rgba(139,92,246,0.25)",
  scale = 1.02,
  perspective = 900,
}: TiltCardProps) {
  const card  = useRef<HTMLDivElement>(null);
  const glow  = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const level  = getAnimLevel();
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const tiltOn = level !== "off" && !coarse;

  const move = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!tiltOn || !card.current) return;
      const rect = card.current.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const rx = ((e.clientY - cy) / (rect.height / 2)) * -maxTilt;
      const ry = ((e.clientX - cx) / (rect.width  / 2)) *  maxTilt;

      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (!card.current) return;
        card.current.style.transform =
          `perspective(${perspective}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})`;

        if (glow.current && level === "high") {
          const glowX = ((e.clientX - rect.left) / rect.width)  * 100;
          const glowY = ((e.clientY - rect.top)  / rect.height) * 100;
          glow.current.style.background =
            `radial-gradient(circle at ${glowX}% ${glowY}%, ${glowColor} 0%, transparent 65%)`;
          glow.current.style.opacity = "1";
        }
      });
    },
    [tiltOn, maxTilt, perspective, scale, level, glowColor]
  );

  const reset = useCallback(() => {
    if (!card.current) return;
    card.current.style.transition =
      "transform 0.5s cubic-bezier(0.34,1.56,0.64,1)";
    card.current.style.transform  = "perspective(900px) rotateX(0) rotateY(0) scale(1)";
    setTimeout(() => { if (card.current) card.current.style.transition = ""; }, 500);
    if (glow.current) {
      glow.current.style.opacity = "0";
      glow.current.style.transition = "opacity 0.4s";
    }
  }, []);

  return (
    <div
      ref={card}
      className={`relative overflow-hidden ${className}`}
      style={{ willChange: tiltOn ? "transform" : undefined, ...style }}
      onMouseMove={tiltOn ? move  : undefined}
      onMouseLeave={tiltOn ? reset : undefined}
    >
      {/* Spotlight glow layer */}
      {level === "high" && (
        <div
          ref={glow}
          className="absolute inset-0 pointer-events-none rounded-[inherit] opacity-0 transition-opacity"
          style={{ zIndex: 1 }}
          aria-hidden
        />
      )}
      <div className="relative" style={{ zIndex: 2 }}>{children}</div>
    </div>
  );
}
