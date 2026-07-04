import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
/**
 * SpotlightCursor — desktop-only radial glow that follows the cursor.
 * Renders only when animationLevel is "high" and pointer is not coarse (touch device).
 */

import { useEffect, useRef, useState } from "react";


export function SpotlightCursor() {
  const ref       = useRef<HTMLDivElement>(null);
  const rafRef    = useRef<number>(0);
  const target    = useRef({ x: -400, y: -400 });
  const current   = useRef({ x: -400, y: -400 });
  const [active, setActive] = useState(false);

  useEffect(() => {
    // Only on non-touch, high-animation, desktop
    const level = getAnimLevel();
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (level !== "high" || coarse) return;

    setActive(true);

    const onMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    // Smooth lerp loop
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const loop = () => {
      current.current.x = lerp(current.current.x, target.current.x, 0.12);
      current.current.y = lerp(current.current.y, target.current.y, 0.12);
      if (ref.current) {
        ref.current.style.transform =
          `translate(${current.current.x - 200}px, ${current.current.y - 200}px)`;
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (!active) return null;

  return (
    <div
      ref={ref}
      className="fixed top-0 left-0 pointer-events-none z-[9999]"
      style={{
        width: 400,
        height: 400,
        background:
          "radial-gradient(circle, rgba(139,92,246,0.07) 0%, rgba(139,92,246,0.03) 40%, transparent 70%)",
        borderRadius: "50%",
        willChange: "transform",
        mixBlendMode: "screen",
      }}
      aria-hidden
    />
  );
}
