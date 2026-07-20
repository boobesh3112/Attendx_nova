/**
 * UndoSnackbar — premium glassmorphism undo notification.
 *
 * Usage:
 *   const { showUndo } = useUndoSnackbar();
 *   showUndo("Student deleted", onUndo);
 *
 * Features:
 *  • Slide-up entrance, slide-down exit
 *  • Countdown progress bar
 *  • Pause timer on hover
 *  • Queue up to 3 snackbars
 *  • Auto dismiss after `duration` ms
 *  • createPortal to body (always visible above everything)
 */

import { useState, useEffect, useRef, useCallback, createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { Undo2, X } from "lucide-react";
import { effectiveAnimLevel } from "../utils/animationMode";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SnackItem {
  id: string;
  message: string;
  onUndo?: () => void;
  duration: number;
}

interface UndoSnackbarContextValue {
  showUndo: (message: string, onUndo?: () => void, duration?: number) => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const UndoSnackbarContext = createContext<UndoSnackbarContextValue>({
  showUndo: () => {},
});

export function useUndoSnackbar() {
  return useContext(UndoSnackbarContext);
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function UndoSnackbarProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<SnackItem[]>([]);

  const showUndo = useCallback((message: string, onUndo?: () => void, duration = 4500) => {
    const id = `snack-${Date.now()}-${Math.random()}`;
    setQueue(prev => [...prev.slice(-2), { id, message, onUndo, duration }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setQueue(prev => prev.filter(s => s.id !== id));
  }, []);

  return (
    <UndoSnackbarContext.Provider value={{ showUndo }}>
      {children}
      {createPortal(
        <div
          className="fixed bottom-24 left-4 right-4 z-[800] flex flex-col gap-2 pointer-events-none"
          aria-live="polite"
        >
          <AnimatePresence mode="sync">
            {queue.map((item, i) => (
              <SnackBar
                key={item.id}
                item={item}
                index={i}
                onDismiss={() => dismiss(item.id)}
              />
            ))}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </UndoSnackbarContext.Provider>
  );
}

// ─── Individual Snackbar ──────────────────────────────────────────────────────

function SnackBar({
  item,
  index,
  onDismiss,
}: {
  item: SnackItem;
  index: number;
  onDismiss: () => void;
}) {
  const level     = effectiveAnimLevel();
  const [progress, setProgress] = useState(1);
  const pausedRef  = useRef(false);
  const startRef   = useRef(Date.now());
  const remainRef  = useRef(item.duration);
  const rafRef     = useRef<number>(0);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    const tick = () => {
      if (!pausedRef.current) {
        const elapsed  = Date.now() - startRef.current;
        const newRemain = Math.max(0, remainRef.current - elapsed);
        startRef.current = Date.now();
        remainRef.current = newRemain;
        setProgress(newRemain / item.duration);
        if (newRemain <= 0) { dismissRef.current(); return; }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [item.duration]);

  const handleUndo = () => {
    item.onUndo?.();
    onDismiss();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0,  scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      onHoverStart={() => { pausedRef.current = true; }}
      onHoverEnd={() => { pausedRef.current = false; startRef.current = Date.now(); }}
      className="pointer-events-auto relative overflow-hidden rounded-2xl"
      style={{
        background: "rgba(20,10,40,0.88)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
      }}
    >
      {/* Countdown bar */}
      <motion.div
        className="absolute top-0 left-0 h-0.5 rounded-t-2xl"
        style={{
          width: `${progress * 100}%`,
          background: "linear-gradient(90deg,#a78bfa,#f472b6)",
          transition: "width 0.1s linear",
        }}
      />

      <div className="flex items-center gap-3 px-4 py-3.5">
        <span className="text-white/85 text-sm font-medium flex-1">{item.message}</span>

        {item.onUndo && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={handleUndo}
            className="flex items-center gap-1.5 text-purple-400 hover:text-purple-300 font-semibold text-sm transition-colors"
          >
            <Undo2 size={14} />
            Undo
          </motion.button>
        )}

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onDismiss}
          className="text-white/35 hover:text-white/70 transition-colors ml-1"
        >
          <X size={14} />
        </motion.button>
      </div>
    </motion.div>
  );
}
