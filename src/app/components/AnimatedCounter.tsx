import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
/**
 * AnimatedCounter — smoothly counts up to a target number when it enters the viewport.
 */

import { useRef, useEffect, useState } from "react";

interface AnimatedCounterProps {
  value: number;
  duration?: number;   // ms
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  easing?: "linear" | "easeOut" | "spring";
}

function easeOutQuart(t: number) { return 1 - Math.pow(1 - t, 4); }


export function AnimatedCounter({
  value,
  duration = 1400,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState(0);
  const ref      = useRef<HTMLSpanElement>(null);
  const startRef = useRef<number | null>(null);
  const rafRef   = useRef<number>(0);

  useEffect(() => {
    const level = getAnimLevel();
    if (level === "off") { setDisplay(value); return; }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        const animate = (ts: number) => {
          if (startRef.current === null) startRef.current = ts;
          const elapsed = ts - startRef.current;
          const progress = Math.min(elapsed / duration, 1);
          setDisplay(easeOutQuart(progress) * value);
          if (progress < 1) rafRef.current = requestAnimationFrame(animate);
          else setDisplay(value);
        };
        rafRef.current = requestAnimationFrame(animate);
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  const formatted = display.toFixed(decimals);

  return (
    <span ref={ref} className={className}>
      {prefix}{formatted}{suffix}
    </span>
  );
}
