import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";

interface AnimatedPinBoxProps {
  value: string;
  isFilled: boolean;
  isError: boolean;
  isSuccess: boolean;
  index: number;
}

export function AnimatedPinBox({ value, isFilled, isError, isSuccess, index }: AnimatedPinBoxProps) {
  const [showBorderTrace, setShowBorderTrace] = useState(false);

  useEffect(() => {
    if (isFilled && !isError && !isSuccess) {
      setShowBorderTrace(true);
      const timer = setTimeout(() => setShowBorderTrace(false), 800);
      return () => clearTimeout(timer);
    }
  }, [isFilled, isError, isSuccess]);

  return (
    <div className="relative">
      {/* Main PIN Box */}
      <motion.div
        initial={false}
        animate={{
          scale: isFilled ? [1, 1.05, 1] : 1,
          borderColor: isError
            ? "rgba(239, 68, 68, 0.8)"
            : isSuccess
            ? "rgba(34, 197, 94, 0.8)"
            : isFilled
            ? "rgba(139, 92, 246, 0.6)"
            : "rgba(255, 255, 255, 0.2)",
        }}
        transition={{
          scale: { duration: 0.3, ease: "easeOut" },
          borderColor: { duration: 0.2 },
        }}
        className="w-16 h-20 rounded-2xl flex items-center justify-center relative overflow-hidden"
        style={{
          background: isError
            ? "rgba(239, 68, 68, 0.1)"
            : isSuccess
            ? "rgba(34, 197, 94, 0.1)"
            : "rgba(255, 255, 255, 0.08)",
          backdropFilter: "blur(12px)",
          border: "2px solid",
        }}
      >
        {/* Digit Display */}
        <AnimatePresence mode="wait">
          {isFilled && (
            <motion.div
              key={value}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "backOut" }}
              className="text-3xl font-bold text-white"
            >
              {value}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Idle Dot */}
        {!isFilled && (
          <motion.div
            initial={{ opacity: 0.3 }}
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-3 h-3 rounded-full bg-white/40"
          />
        )}

        {/* Border Trace Animation */}
        <AnimatePresence>
          {showBorderTrace && !isError && !isSuccess && (
            <motion.div
              className="absolute inset-0 rounded-2xl"
              style={{
                background: "transparent",
                border: "2px solid transparent",
                borderImage:
                  "linear-gradient(90deg, rgba(139,92,246,0.8), rgba(236,72,153,0.8), rgba(139,92,246,0.8)) 1",
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
            >
              {/* Animated border segments */}
              <svg className="absolute inset-0 w-full h-full" style={{ overflow: "visible" }}>
                <motion.rect
                  x="1"
                  y="1"
                  width="calc(100% - 2px)"
                  height="calc(100% - 2px)"
                  rx="14"
                  fill="none"
                  stroke="url(#borderGradient)"
                  strokeWidth="2"
                  strokeDasharray="200"
                  initial={{ strokeDashoffset: 200 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
                <defs>
                  <linearGradient id="borderGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(139,92,246,0.9)" />
                    <stop offset="50%" stopColor="rgba(236,72,153,0.9)" />
                    <stop offset="100%" stopColor="rgba(139,92,246,0.9)" />
                  </linearGradient>
                </defs>
              </svg>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Glow */}
        {isSuccess && (
          <motion.div
            className="absolute inset-0 rounded-2xl"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0, 0.6, 0], scale: [0.8, 1.2, 1.5] }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{
              background: "radial-gradient(circle, rgba(34,197,94,0.3) 0%, transparent 70%)",
              pointerEvents: "none",
            }}
          />
        )}

        {/* Error Pulse */}
        {isError && (
          <motion.div
            className="absolute inset-0 rounded-2xl"
            animate={{ opacity: [0.3, 0, 0.3, 0] }}
            transition={{ duration: 0.5, repeat: 2 }}
            style={{
              background: "rgba(239, 68, 68, 0.2)",
              pointerEvents: "none",
            }}
          />
        )}
      </motion.div>

      {/* Success Ring Animation */}
      {isSuccess && (
        <motion.div
          className="absolute inset-0 rounded-2xl"
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={{
            border: "2px solid rgba(34,197,94,0.6)",
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
