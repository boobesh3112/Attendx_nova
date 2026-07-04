/**
 * Tooltip — glass morphism tooltip with position auto-detection.
 *
 * Desktop only (hidden on touch/coarse-pointer devices).
 * 600ms hover delay, instant hide on leave.
 * Auto-flips if near screen edge.
 */

import { useState, useRef, useCallback, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";

type Position = "top" | "bottom" | "left" | "right";

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: Position;
  delay?: number;           // ms, default 600
  className?: string;
}

const OFFSET   = 8;   // px gap between trigger and tooltip
const ARROW_SZ = 6;   // px half-size of arrow

export function Tooltip({
  content,
  children,
  position = "top",
  delay = 600,
  className = "",
}: TooltipProps) {
  const id       = useId();
  const trigRef  = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const [visible, setVisible] = useState(false);
  const [coords, setCoords]   = useState({ x: 0, y: 0, pos: position });

  // Coarse pointer = touch device — never show tooltip
  const isCoarse = typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches;

  const show = useCallback(() => {
    if (isCoarse) return;
    timerRef.current = setTimeout(() => {
      const el = trigRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw   = window.innerWidth;
      const vh   = window.innerHeight;

      // Auto-flip position if near edge
      let pos: Position = position;
      if (pos === "top"    && rect.top   < 60)          pos = "bottom";
      if (pos === "bottom" && rect.bottom > vh - 60)     pos = "top";
      if (pos === "left"   && rect.left  < 160)          pos = "right";
      if (pos === "right"  && rect.right > vw - 160)     pos = "left";

      let x = 0, y = 0;
      switch (pos) {
        case "top":    x = rect.left + rect.width / 2; y = rect.top   - OFFSET; break;
        case "bottom": x = rect.left + rect.width / 2; y = rect.bottom + OFFSET; break;
        case "left":   x = rect.left - OFFSET;          y = rect.top   + rect.height / 2; break;
        case "right":  x = rect.right + OFFSET;          y = rect.top   + rect.height / 2; break;
      }
      setCoords({ x, y, pos });
      setVisible(true);
    }, delay);
  }, [isCoarse, position, delay]);

  const hide = useCallback(() => {
    clearTimeout(timerRef.current);
    setVisible(false);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (isCoarse) return <>{children}</>;

  const { x, y, pos } = coords;

  // Offset/transform for each position
  const transform = {
    top:    `translate(-50%, -100%)`,
    bottom: `translate(-50%, 0)`,
    left:   `translate(-100%, -50%)`,
    right:  `translate(0, -50%)`,
  }[pos];

  const motionInitial = {
    top:    { opacity: 0, scale: 0.85, y: 4 },
    bottom: { opacity: 0, scale: 0.85, y: -4 },
    left:   { opacity: 0, scale: 0.85, x: 4 },
    right:  { opacity: 0, scale: 0.85, x: -4 },
  }[pos];

  // Arrow placement
  const arrowStyle: React.CSSProperties = {
    position: "absolute",
    width: 0,
    height: 0,
    ...(pos === "top"    && { bottom: -ARROW_SZ, left: "50%", transform: "translateX(-50%)", borderLeft: `${ARROW_SZ}px solid transparent`, borderRight: `${ARROW_SZ}px solid transparent`, borderTop: `${ARROW_SZ}px solid rgba(167,139,250,0.5)` }),
    ...(pos === "bottom" && { top: -ARROW_SZ,    left: "50%", transform: "translateX(-50%)", borderLeft: `${ARROW_SZ}px solid transparent`, borderRight: `${ARROW_SZ}px solid transparent`, borderBottom: `${ARROW_SZ}px solid rgba(167,139,250,0.5)` }),
    ...(pos === "left"   && { right: -ARROW_SZ,  top: "50%",  transform: "translateY(-50%)", borderTop: `${ARROW_SZ}px solid transparent`, borderBottom: `${ARROW_SZ}px solid transparent`, borderLeft: `${ARROW_SZ}px solid rgba(167,139,250,0.5)` }),
    ...(pos === "right"  && { left: -ARROW_SZ,   top: "50%",  transform: "translateY(-50%)", borderTop: `${ARROW_SZ}px solid transparent`, borderBottom: `${ARROW_SZ}px solid transparent`, borderRight: `${ARROW_SZ}px solid rgba(167,139,250,0.5)` }),
  };

  return (
    <>
      <div
        ref={trigRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        aria-describedby={id}
        className={`inline-flex ${className}`}
        style={{ display: "contents" }}
      >
        {children}
      </div>

      {createPortal(
        <AnimatePresence>
          {visible && (
            <motion.div
              id={id}
              role="tooltip"
              initial={motionInitial}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.18, ease: [0.34, 1.56, 0.64, 1] }}
              style={{
                position: "fixed",
                left: x,
                top:  y,
                transform,
                zIndex: 9990,
                pointerEvents: "none",
                maxWidth: 200,
              }}
            >
              <div
                style={{
                  background: "rgba(20,10,40,0.9)",
                  backdropFilter: "blur(12px)",
                  border: "1px solid rgba(167,139,250,0.4)",
                  boxShadow: "0 4px 16px rgba(167,139,250,0.2)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  color: "white",
                  fontSize: 12,
                  fontWeight: 500,
                  lineHeight: 1.4,
                  whiteSpace: "normal",
                  position: "relative",
                }}
              >
                {content}
                <div style={arrowStyle} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
