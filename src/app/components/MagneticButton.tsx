import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
/**
 * MagneticButton — wraps any element and pulls it toward the cursor
 * on hover, then snaps back with spring physics.
 * Disabled in "off" / "balanced" animation modes and on touch devices.
 */

import { useRef, useCallback } from "react";


interface MagneticButtonProps {
  children: React.ReactNode;
  strength?: number;   // 0–1, default 0.35
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  as?: "div" | "button";
  disabled?: boolean;
}

export function MagneticButton({
  children,
  strength = 0.35,
  className = "",
  style,
  onClick,
  onMouseEnter,
  onMouseLeave,
  as: Tag = "div",
  disabled = false,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement & HTMLButtonElement>(null);
  const rafRef = useRef<number>(0);
  const isHigh = getAnimLevel() === "high";
  const isCoarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const magnetic = isHigh && !isCoarse && !disabled;

  const move = useCallback(
    (e: React.MouseEvent) => {
      if (!magnetic || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = (e.clientX - cx) * strength;
      const dy = (e.clientY - cy) * strength;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (ref.current) {
          ref.current.style.transform = `translate(${dx}px, ${dy}px)`;
        }
      });
    },
    [magnetic, strength]
  );

  const reset = useCallback(() => {
    if (!ref.current) return;
    ref.current.style.transition = "transform 0.45s cubic-bezier(0.34,1.56,0.64,1)";
    ref.current.style.transform  = "translate(0,0)";
    setTimeout(() => {
      if (ref.current) ref.current.style.transition = "";
    }, 450);
    onMouseLeave?.();
  }, [onMouseLeave]);

  const enter = useCallback(
    (e: React.MouseEvent) => {
      move(e);
      onMouseEnter?.();
    },
    [move, onMouseEnter]
  );

  return (
    <Tag
      ref={ref as any}
      className={className}
      style={{ willChange: magnetic ? "transform" : undefined, ...style }}
      onMouseMove={magnetic ? move  : undefined}
      onMouseEnter={enter}
      onMouseLeave={reset}
      onClick={onClick}
    >
      {children}
    </Tag>
  );
}
