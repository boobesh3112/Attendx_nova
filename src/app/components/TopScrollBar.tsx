/**
 * TopScrollBar — thin 3 px gradient progress bar fixed at the very top of
 * the viewport. Fills left → right as the user scrolls down the page.
 *
 * Uses framer-motion's useScroll + useTransform so it stays in sync with
 * the scroll position without any manual event listeners.
 */

import { useScroll, useTransform, motion } from "motion/react";

export function TopScrollBar() {
  const { scrollYProgress } = useScroll();

  // Map 0–1 scroll progress to scaleX 0–1 (origin left)
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <motion.div
      aria-hidden
      style={{
        scaleX,
        transformOrigin: "left",
        willChange: "transform",
      }}
      className="fixed top-0 left-0 right-0 z-[9000] pointer-events-none"
    >
      <div
        style={{
          height: 3,
          background: "linear-gradient(90deg, #a855f7, #ec4899, #f97316)",
          boxShadow: "0 0 10px rgba(168,85,247,0.7), 0 0 20px rgba(236,72,153,0.4)",
        }}
      />
    </motion.div>
  );
}
