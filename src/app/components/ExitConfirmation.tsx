/**
 * ExitConfirmation — custom in-app exit dialog.
 *
 * Intercepts the Android/browser back button via History API popstate.
 * Does NOT use beforeunload/returnValue (which trigger ugly native dialogs).
 * On "Exit": logs the user out and navigates to /login (safe for PWA + browser).
 */

import { useEffect, useRef, useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { LogOut, X } from "lucide-react";
import { useNavigate } from "react-router";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

const MESSAGES = [
  "Leaving already? 👋",
  "See you soon! 🌟",
  "Don't forget to mark attendance tomorrow! 📋",
  "All your data is saved. Come back anytime! 💾",
  "Take care! Your class needs you. 🎓",
];

interface ExitConfirmationProps {
  interceptBack?: boolean;
}

export function ExitConfirmation({ interceptBack = true }: ExitConfirmationProps) {
  const navigate        = useNavigate();
  const [show, setShow] = useState(false);
  const [msg,  setMsg]  = useState(MESSAGES[0]);
  const historyPushed   = useRef(false);

  const randomMsg = () => MESSAGES[Math.floor(Math.random() * MESSAGES.length)];

  const openDialog = useCallback(() => {
    setMsg(randomMsg());
    setShow(true);
    sounds.playClick();
    haptics.light();
  }, []);

  const handleCancel = useCallback(() => {
    setShow(false);
    // Re-push so the next back press is intercepted again
    if (interceptBack) window.history.pushState(null, "", window.location.href);
    sounds.playClick();
    haptics.light();
  }, [interceptBack]);

  const handleExit = useCallback(() => {
    setShow(false);
    sounds.playClick();
    haptics.medium();
    // Log out and go to login — works in browser, PWA, and standalone mode
    setTimeout(() => {
      localStorage.removeItem("session");
      navigate("/login", { replace: true });
    }, 200);
  }, [navigate]);

  // Back-button intercept only — NO beforeunload to avoid native browser dialogs
  useEffect(() => {
    if (!interceptBack) return;

    if (!historyPushed.current) {
      window.history.pushState(null, "", window.location.href);
      historyPushed.current = true;
    }

    const handlePop = () => {
      window.history.pushState(null, "", window.location.href);
      openDialog();
    };

    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [interceptBack, openDialog]);

  return createPortal(
    <AnimatePresence>
      {show && (
        <>
          <motion.div
            key="exit-bd"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[700] bg-black/70 backdrop-blur-sm"
            onClick={handleCancel}
          />
          <motion.div
            key="exit-dlg"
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
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 rounded-full"
                style={{ background: "linear-gradient(90deg,#a78bfa,#f472b6)" }} />

              <button onClick={handleCancel}
                className="absolute top-4 right-4 text-white/30 hover:text-white/70 transition-colors">
                <X size={16} />
              </button>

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
                Exit to the login screen?
              </p>

              <div className="grid grid-cols-2 gap-3">
                <motion.button whileTap={{ scale: 0.96 }} onClick={handleCancel}
                  className="py-3.5 glass rounded-2xl text-white font-semibold border border-white/15 hover:bg-white/10 transition-all">
                  Stay
                </motion.button>
                <motion.button whileTap={{ scale: 0.96 }}
                  whileHover={{ boxShadow: "0 0 20px rgba(167,139,250,0.4)" }}
                  onClick={handleExit}
                  className="py-3.5 rounded-2xl text-white font-semibold transition-all"
                  style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>
                  Exit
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
