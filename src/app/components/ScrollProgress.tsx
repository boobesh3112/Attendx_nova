/**
 * ScrollProgress — floating circular scroll indicator.
 * Shows page scroll % as an SVG arc; clicking scrolls to top.
 * Only renders when page has scrolled > 5%.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronUp } from "lucide-react";
import { effectiveAnimLevel } from "../utils/animationMode";

const RADIUS = 20;
const STROKE = 3;
const CIRCUM = 2 * Math.PI * RADIUS;
const SIZE   = (RADIUS + STROKE + 2) * 2;

export function ScrollProgress({ container }: { container?: React.RefObject<HTMLElement> }) {
  const [pct, setPct] = useState(0);
  const [visible, setVisible] = useState(false);
  const rafRef = useRef<number>(0);
  const level = effectiveAnimLevel();

  const update = useCallback(() => {
    const el = container?.current ?? document.documentElement;
    const scrolled = el.scrollTop ?? window.scrollY;
    const total    = (el.scrollHeight - el.clientHeight) || 1;
    const p = Math.min(1, scrolled / total);
    setPct(p);
    setVisible(p > 0.05);
  }, [container]);

  useEffect(() => {
    const target = container?.current ?? window;
    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(update);
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      target.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, [update, container]);

  const scrollToTop = () => {
    const el = container?.current;
    if (el) {
      el.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const dashoffset = CIRCUM * (1 - pct);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          onClick={scrollToTop}
          className="fixed bottom-28 right-4 z-40 flex items-center justify-center"
          style={{ width: SIZE, height: SIZE }}
          aria-label="Scroll to top"
        >
          {/* SVG progress ring */}
          <svg
            width={SIZE}
            height={SIZE}
            className="absolute inset-0 -rotate-90"
            style={{ willChange: "transform" }}
          >
            {/* Track */}
            <circle
              cx={SIZE / 2} cy={SIZE / 2}
              r={RADIUS}
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={STROKE}
            />
            {/* Progress */}
            <motion.circle
              cx={SIZE / 2} cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="url(#spGrad)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUM}
              animate={{ strokeDashoffset: dashoffset }}
              transition={level === "off" ? { duration: 0 } : { duration: 0.15, ease: "linear" }}
            />
            <defs>
              <linearGradient id="spGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#f472b6" />
              </linearGradient>
            </defs>
          </svg>

          {/* Centre icon */}
          <div
            className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(255,255,255,0.1)",
              backdropFilter: "blur(8px)",
            }}
          >
            <ChevronUp size={14} className="text-white" />
          </div>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
