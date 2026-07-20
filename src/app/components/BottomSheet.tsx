/**
 * BottomSheet — Premium Android-style draggable sheet.
 *
 * Features:
 *   • Slides up from bottom with spring physics
 *   • Drag handle — swipe down 100px OR velocity > 400 to dismiss
 *   • Tap backdrop to dismiss
 *   • Body scroll lock while open (ref-counted for nested sheets)
 *   • Content scrolls independently with overscroll-behavior: contain
 *   • Safe-area padding for notched phones
 *   • Keyboard-aware (sheet lifts when soft keyboard opens)
 *   • Works on both touch and desktop mouse
 *   • Staggered children entrance after sheet settles
 */

import { useRef, useEffect, useCallback, useState } from "react";
import { useScreenSize, getSheetConfig } from "../hooks/useScreenSize";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useDragControls } from "motion/react";
import { X } from "lucide-react";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

// ─── Scroll lock (reference-counted — safe for nested sheets) ─────────────────

function lockScroll() {
  const count = parseInt(document.body.dataset.sheetCount ?? "0", 10);
  if (count === 0) {
    const y = window.scrollY;
    document.body.dataset.scrollY   = String(y);
    document.body.style.overflow    = "hidden";
    document.body.style.position    = "fixed";
    document.body.style.top         = `-${y}px`;
    document.body.style.width       = "100%";
  }
  document.body.dataset.sheetCount = String(count + 1);
}

function unlockScroll() {
  const count    = parseInt(document.body.dataset.sheetCount ?? "0", 10);
  const newCount = Math.max(0, count - 1);
  document.body.dataset.sheetCount = String(newCount);
  if (newCount === 0) {
    const y = parseInt(document.body.dataset.scrollY ?? "0", 10);
    document.body.style.overflow  = "";
    document.body.style.position  = "";
    document.body.style.top       = "";
    document.body.style.width     = "";
    window.scrollTo(0, y);
  }
}

// ─── Size presets ─────────────────────────────────────────────────────────────

type SheetSize = "sm" | "md" | "lg" | "xl" | "auto";

const SIZE_MAX: Record<SheetSize, string> = {
  sm:   "45vh",
  md:   "65vh",
  lg:   "82vh",
  xl:   "92vh",
  auto: "92vh",   // constrained by content up to 92vh
};

// ─── Props ────────────────────────────────────────────────────────────────────

export interface BottomSheetProps {
  isOpen:          boolean;
  onClose:         () => void;
  title?:          string;
  children:        React.ReactNode;
  size?:           SheetSize;
  /** Hide the X close button (still closeable via drag/backdrop) */
  hideClose?:      boolean;
  /** Prevent closing by tapping the backdrop */
  noDismissOnBackdrop?: boolean;
  /** CSS z-index (default 200) */
  zIndex?:         number;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function BottomSheet({
  isOpen,
  onClose,
  title,
  children,
  size = "auto",
  hideClose = false,
  noDismissOnBackdrop = false,
  zIndex = 200,
}: BottomSheetProps) {
  const dragControls  = useDragControls();
  const onCloseRef    = useRef(onClose);
  onCloseRef.current  = onClose;

  // Body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    lockScroll();
    sounds.playClick();
    return unlockScroll;
  }, [isOpen]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handler, { capture: true });
    return () => window.removeEventListener("keydown", handler, { capture: true });
  }, [isOpen]);

  const handleDragEnd = useCallback(
    (_: unknown, info: { offset: { y: number }; velocity: { y: number } }) => {
      const shouldDismiss =
        info.offset.y > 100 || info.velocity.y > 400;
      if (shouldDismiss) {
        haptics.light();
        onCloseRef.current();
      }
    },
    []
  );

  // Dynamic screen sizing
  const { width, height } = useScreenSize();
  const sc = getSheetConfig(width, height);

  // Keyboard-aware: track visual viewport height
  const [keyboardH, setKeyboardH] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const handler = () => {
      const kh = Math.max(0, window.innerHeight - vv.height);
      setKeyboardH(kh > 80 ? kh : 0);
    };
    vv.addEventListener("resize", handler);
    return () => vv.removeEventListener("resize", handler);
  }, []);

  // Size_MAX still used as a cap; sc.maxHeight provides the responsive value
  const maxH = sc.maxHeight !== "85vh" ? sc.maxHeight : SIZE_MAX[size];

  const content = (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0"
            style={{ zIndex, background: "rgba(0,0,0,0.62)", backdropFilter: "blur(4px)" }}
            onClick={noDismissOnBackdrop ? undefined : () => onCloseRef.current()}
            aria-hidden
          />

          {/* Sheet */}
          <motion.div
            key="sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 42, mass: 0.9 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}   // only drag via handle
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.25 }}
            onDragEnd={handleDragEnd}
            style={{
              zIndex: zIndex + 1,
              maxHeight: maxH,
              willChange: "transform",
              paddingBottom: keyboardH > 0
                ? `${keyboardH}px`
                : "env(safe-area-inset-bottom, 12px)",
              transition: "padding-bottom 0.3s ease",
            }}
            className={`fixed bottom-0 left-0 right-0 flex flex-col overflow-hidden transition-all duration-300 ${sc.borderRadius}`}
            aria-modal="true"
            role="dialog"
            aria-label={title}
          >
            {/* Glass background */}
            <div
              className={`absolute inset-0 ${sc.borderRadius}`}
              style={{
                background: "rgba(20,10,40,0.92)",
                backdropFilter: "blur(24px)",
                WebkitBackdropFilter: "blur(24px)",
                borderTop: "1px solid rgba(255,255,255,0.1)",
              }}
            />

            {/* Drag handle — pointer events on this element start the drag */}
            <div
              className="relative z-10 flex flex-col items-center pt-3 pb-1 flex-shrink-0 cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => dragControls.start(e)}
              aria-label="Drag to close"
            >
              <motion.div
                className={`${sc.handleWidth} h-1 rounded-full transition-all duration-300`}
                style={{ background: "rgba(255,255,255,0.22)" }}
                whileHover={{ scaleX: 1.2, background: "rgba(255,255,255,0.4)" }}
                transition={{ duration: 0.15 }}
              />
            </div>

            {/* Header */}
            {(title || !hideClose) && (
              <div className="relative z-10 flex items-center justify-between px-6 pt-1 pb-3 flex-shrink-0">
                <h2 className={`${sc.titleSize} font-semibold text-white tracking-tight transition-all duration-300`}>
                  {title ?? ""}
                </h2>
                {!hideClose && (
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onCloseRef.current()}
                    className="glass p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/15 transition-all focus:outline-none focus:ring-2 focus:ring-white/30"
                    aria-label="Close"
                  >
                    <X size={18} />
                  </motion.button>
                )}
              </div>
            )}

            {/* Scrollable content */}
            <div
              className="relative z-10 overflow-y-auto flex-1 min-h-0"
              style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" } as React.CSSProperties}
            >
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.28 }}
                className="px-6 pb-6"
              >
                {children}
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
