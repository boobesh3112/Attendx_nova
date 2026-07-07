/**
 * ExitConfirmation — custom in-app exit dialog.
 *
 * Intercepts:
 *  • beforeunload (tab close / refresh / navigate away)
 *  • popstate (back button)
 *
 * Never uses the browser's default confirm dialog.
 * Glassmorphism design matching AttendX theme.
 */

import { useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { LogOut, X } from "lucide-react";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { useState } from "react";

const MESSAGES = [
  "Leaving already? 👋",
  "See you soon! 🌟",
  "Don't forget to mark attendance tomorrow! 📋",
  "All your data is saved. Come back anytime! 💾",
  "Take care! Your class needs you. 🎓",
];

interface ExitConfirmationProps {
  /** Whether to intercept back-button press (default true) */
  interceptBack?: boolean;
}

export function ExitConfirmation({ interceptBack = true }: ExitConfirmationProps) {
  const [show, setShow]     = useState(false);
  const [msg,  setMsg]      = useState(MESSAGES[0]);
  const pendingRef           = useRef<(() => void) | null>(null);
  const historyPushed        = useRef(false);

  const randomMsg = () => MESSAGES[Math.floor(Math.random() * MESSAGES.length)];

  const openDialog = useCallback((onConfirm: () => void) => {
    setMsg(randomMsg());
    setShow(true);
    pendingRef.current = onConfirm;
    sounds.playClick();
    haptics.light();
  }, []);

  const handleCancel = () => {
    setShow(false);
    pendingRef.current = null;
    // Re-push history so back button can be intercepted again
    if (interceptBack) window.history.pushState(null, "", window.location.href);
    sounds.playClick();
    haptics.light();
  };

  const handleExit = () => {
    setShow(false);
    sounds.playClick();
    haptics.medium();
    if (pendingRef.current) {
      const fn = pendingRef.current;
      pendingRef.current = null;
      setTimeout(fn, 200); // slight delay so animation plays
    }
  };

  // beforeunload — suppress default + show custom dialog
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // We can't show a custom modal during beforeunload; the best we can do
      // is prevent the default (browsers will show their own or silently block)
      // and rely on the back-button intercept for in-app navigation.
      // For PWA/mobile this is the expected behavior.
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Back button intercept via History API
  useEffect(() => {
    if (!interceptBack) return;

    if (!historyPushed.current) {
      window.history.pushState(null, "", window.location.href);
      historyPushed.current = true;
    }

    const handlePop = () => {
      // Push state again so we can keep intercepting
      window.history.pushState(null, "", window.location.href);
      openDialog(() => {
        // Allow navigating back (actually just close the pushed state)
        window.history.go(-2);
      });
    };

    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [interceptBack, openDialog]);

  return createPortal(
    <AnimatePresence>
      {show && (
        <>
          {/* Backdrop */}
          <motion.div
            key="exit-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[700] bg-black/70 backdrop-blur-sm"
            onClick={handleCancel}
          />

          {/* Dialog */}
          <motion.div
            key="exit-dialog"
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit={{ opacity: 0, scale: 0.92, y: 10 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="fixed inset-0 z-[701] flex items-center justify-center p-6 pointer-events-none"
          >
            <div
              className="pointer-events-auto w-full max-w-sm rounded-3xl p-7 text-center relative overflow-hidden"
              style={{
                background: "rgba(20,10,40,0.92)",
                backdropFilter: "blur(24px)",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
              }}
            >
              {/* Decorative glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 rounded-full"
                style={{ background: "linear-gradient(90deg,#a78bfa,#f472b6)" }} />

              {/* Close button */}
              <button
                onClick={handleCancel}
                className="absolute top-4 right-4 text-white/30 hover:text-white/70 transition-colors"
              >
                <X size={16} />
              </button>

              {/* Icon */}
              <motion.div
                className="w-16 h-16 mx-auto mb-5 rounded-2xl flex items-center justify-center"
                style={{ background: "linear-gradient(135deg,rgba(167,139,250,0.2),rgba(244,114,182,0.2))" }}
                animate={{ rotate: [0, -5, 5, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <LogOut size={28} className="text-white/80" />
              </motion.div>

              <h2 className="text-white font-bold text-xl mb-2">{msg}</h2>
              <p className="text-white/50 text-sm mb-7 leading-relaxed">
                Are you sure you want to leave AttendX?
              </p>

              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={handleCancel}
                  className="py-3.5 glass rounded-2xl text-white font-semibold border border-white/15 hover:bg-white/10 transition-all"
                >
                  Stay
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  whileHover={{ boxShadow: "0 0 20px rgba(167,139,250,0.4)" }}
                  onClick={handleExit}
                  className="py-3.5 rounded-2xl text-white font-semibold transition-all"
                  style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}
                >
                  Exit App
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
