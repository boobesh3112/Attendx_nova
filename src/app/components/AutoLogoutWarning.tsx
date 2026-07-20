import { motion, AnimatePresence } from "motion/react";
import { Clock, LogOut, RefreshCw } from "lucide-react";
import { AnimatedIcon } from "./AnimatedIcon";

interface AutoLogoutWarningProps {
  show: boolean;
  secondsLeft: number;
  onStay: () => void;
  onLogout: () => void;
}

export function AutoLogoutWarning({ show, secondsLeft, onStay, onLogout }: AutoLogoutWarningProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[600] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ scale: 0.85, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 20, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="glass-strong rounded-3xl p-8 max-w-sm w-full text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-red-500/10 pointer-events-none rounded-3xl" />

            <div className="relative z-10">
              <div className="w-20 h-20 mx-auto mb-5 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-2xl shadow-orange-500/40">
                <AnimatedIcon icon={Clock} size={36} iconCls="text-white" anim="pulse" />
              </div>

              <h2 className="text-2xl font-bold text-white mb-2">Still there?</h2>
              <p className="text-white/60 text-sm mb-2 leading-relaxed">
                You'll be logged out due to inactivity.
              </p>

              {/* Countdown */}
              <motion.div
                key={secondsLeft}
                initial={{ scale: 1.2 }}
                animate={{ scale: 1 }}
                className="text-5xl font-mono font-bold text-orange-400 mb-6"
              >
                {secondsLeft}s
              </motion.div>

              {/* Progress bar */}
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mb-6">
                <motion.div
                  initial={{ width: "100%" }}
                  animate={{ width: `${(secondsLeft / 60) * 100}%` }}
                  transition={{ duration: 0.9, ease: "linear" }}
                  className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={onLogout}
                  className="py-3 glass rounded-2xl text-red-400 font-semibold border border-red-500/30 hover:bg-red-500/10 transition-all flex items-center justify-center gap-2"
                >
                  <AnimatedIcon icon={LogOut} size={16} anim="bounce" />
                  Logout
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={onStay}
                  className="py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-semibold shadow-lg shadow-purple-500/30 transition-all flex items-center justify-center gap-2"
                >
                  <AnimatedIcon icon={RefreshCw} size={16} anim="spin" />
                  Stay
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
