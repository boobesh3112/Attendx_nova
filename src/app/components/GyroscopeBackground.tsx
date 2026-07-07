/**
 * GyroscopeBackground — device-orientation driven AMOLED specular effect.
 *
 * Enabled only when:
 *  1. Theme is "amoled"
 *  2. DeviceOrientationEvent is supported
 *  3. Animation level is "high"
 *  4. prefers-reduced-motion is off
 *  5. User hasn't disabled it
 *
 * Effect: A soft specular highlight blob follows device tilt, creating a
 * holographic depth illusion on the glass cards.
 */

import { useEffect, useRef, useState } from "react";
import { effectiveAnimLevel } from "../utils/animationMode";
import { themeSystem } from "../utils/themeSystem";

export function GyroscopeBackground() {
  const level = effectiveAnimLevel();
  const [enabled, setEnabled] = useState(false);
  const blobRef = useRef<HTMLDivElement>(null);
  const rafRef  = useRef<number>(0);
  const tiltRef = useRef({ x: 0, y: 0 });
  const curRef  = useRef({ x: 50, y: 50 });

  // Only activate on AMOLED + high + gyroscope available
  useEffect(() => {
    if (level !== "high") return;
    if (themeSystem.getTheme() !== "amoled") return;
    if (!("DeviceOrientationEvent" in window)) return;
    if (localStorage.getItem("gyroscopeDisabled") === "true") return;
    setEnabled(true);
  }, [level]);

  useEffect(() => {
    if (!enabled) return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      // beta = front/back tilt (-180 to 180), gamma = left/right (-90 to 90)
      const beta  = Math.max(-45, Math.min(45, e.beta  ?? 0));
      const gamma = Math.max(-45, Math.min(45, e.gamma ?? 0));
      // Map to 0–100 percentage
      tiltRef.current = {
        x: 50 + (gamma / 45) * 35,
        y: 50 + (beta  / 45) * 35,
      };
    };

    window.addEventListener("deviceorientation", handleOrientation, { passive: true });

    // Lerp loop
    const loop = () => {
      curRef.current.x += (tiltRef.current.x - curRef.current.x) * 0.06;
      curRef.current.y += (tiltRef.current.y - curRef.current.y) * 0.06;
      if (blobRef.current) {
        blobRef.current.style.background =
          `radial-gradient(ellipse 55% 45% at ${curRef.current.x}% ${curRef.current.y}%,` +
          `rgba(139,92,246,0.14) 0%,rgba(56,189,248,0.08) 40%,transparent 70%)`;
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
      cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={blobRef}
      className="fixed inset-0 pointer-events-none z-[1]"
      aria-hidden
      style={{ willChange: "background" }}
    />
  );
}
