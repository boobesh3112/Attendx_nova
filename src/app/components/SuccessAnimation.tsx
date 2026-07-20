import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle } from "lucide-react";

interface SuccessAnimationProps {
  show: boolean;
  message?: string;
  onDone?: () => void;
  duration?: number;
}

export function SuccessAnimation({ show, message = "Success!", onDone, duration = 1800 }: SuccessAnimationProps) {
  useEffect(() => {
    if (show && onDone) {
      const t = setTimeout(onDone, duration);
      return () => clearTimeout(t);
    }
  }, [show, onDone, duration]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[500] flex items-center justify-center bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", damping: 14, stiffness: 260 }}
            className="flex flex-col items-center gap-4"
          >
            {/* Outer glow ring */}
            <div className="relative">
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.4, 1], opacity: [0, 0.5, 0] }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="absolute inset-0 rounded-full bg-green-400"
                style={{ filter: "blur(20px)" }}
              />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", damping: 12, stiffness: 300, delay: 0.1 }}
                className="w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-500/50 relative"
              >
                {/* Checkmark draw animation */}
                <motion.div
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", damping: 10, stiffness: 400, delay: 0.2 }}
                >
                  <CheckCircle size={48} className="text-white" strokeWidth={2.5} />
                </motion.div>
              </motion.div>

              {/* Particles */}
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
                  animate={{
                    scale: [0, 1, 0],
                    x: Math.cos((i / 8) * Math.PI * 2) * 60,
                    y: Math.sin((i / 8) * Math.PI * 2) * 60,
                    opacity: [1, 1, 0],
                  }}
                  transition={{ duration: 0.7, delay: 0.25 + i * 0.03, ease: "easeOut" }}
                  className="absolute w-3 h-3 rounded-full bg-green-400"
                  style={{ top: "50%", left: "50%", marginTop: -6, marginLeft: -6 }}
                />
              ))}
            </div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-white font-bold text-xl text-center"
            >
              {message}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
