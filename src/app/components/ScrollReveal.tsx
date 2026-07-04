import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
/**
 * ScrollReveal — children animate in when they enter the viewport.
 * Uses IntersectionObserver + motion for GPU-accelerated transitions.
 */

import { useRef, useEffect, useState } from "react";
import { motion } from "motion/react";

type Direction = "up" | "down" | "left" | "right" | "none";

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: Direction;
  delay?: number;
  duration?: number;
  distance?: number;
  once?: boolean;
  className?: string;
  threshold?: number;
}

const OFFSETS: Record<Direction, { x: number; y: number }> = {
  up:    { x: 0,   y: 32  },
  down:  { x: 0,   y: -32 },
  left:  { x: 32,  y: 0   },
  right: { x: -32, y: 0   },
  none:  { x: 0,   y: 0   },
};


export function ScrollReveal({
  children,
  direction = "up",
  delay = 0,
  duration = 0.5,
  distance,
  once = true,
  className = "",
  threshold = 0.15,
}: ScrollRevealProps) {
  const ref     = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const level = getAnimLevel();
    if (level === "off") { setInView(true); return; }

    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold]);

  const off = OFFSETS[direction];
  const dist = distance ?? 1;
  const ix = off.x * dist;
  const iy = off.y * dist;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: ix, y: iy, filter: "blur(4px)" }}
      animate={inView ? { opacity: 1, x: 0, y: 0, filter: "blur(0px)" } : {}}
      transition={{ duration, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
      style={{ willChange: "transform, opacity, filter" }}
    >
      {children}
    </motion.div>
  );
}

/** Staggered wrapper — children reveal one-by-one */
export function StaggerReveal({
  children,
  stagger = 0.08,
  className = "",
}: {
  children: React.ReactNode;
  stagger?: number;
  className?: string;
}) {
  const ref     = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const level = getAnimLevel();
    if (level === "off") { setInView(true); return; }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); observer.disconnect(); } },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={{
        hidden:  {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Item for use inside StaggerReveal */
export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden:  { opacity: 0, y: 20, filter: "blur(4px)" },
        visible: { opacity: 1, y: 0,  filter: "blur(0px)",
                   transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] } },
      }}
      className={className}
      style={{ willChange: "transform, opacity, filter" }}
    >
      {children}
    </motion.div>
  );
}
