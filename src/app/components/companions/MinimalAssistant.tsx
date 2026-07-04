import { motion, AnimatePresence } from "motion/react";
import type { AssistantState, AnimLevel } from "../../utils/aiCompanion";

interface MinimalAssistantProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  compact?: boolean;
  className?: string;
}

const STATE_COLORS: Record<AssistantState, string> = {
  idle: "#8B5CF6",
  curious: "#A78BFA",
  attentive: "#7C3AED",
  hiding: "#6B7280",
  watching: "#8B5CF6",
  excited: "#EC4899",
  anticipating: "#F59E0B",
  success: "#10B981",
  celebrating: "#10B981",
  confused: "#EF4444",
  concerned: "#F97316",
  waving: "#8B5CF6",
  thinking: "#06B6D4",
  processing: "#06B6D4",
};

export function MinimalAssistant({
  state,
  message,
  animLevel = "high",
  compact = false,
  className = "",
}: MinimalAssistantProps) {
  const isStatic = animLevel === "off";
  const size = compact ? 40 : 60;
  const color = STATE_COLORS[state];

  const isActive = ["success", "excited", "celebrating"].includes(state);
  const isProcessing = ["thinking", "processing"].includes(state);

  return (
    <div className={`flex flex-col items-center relative select-none ${className}`}>
      <AnimatePresence>
        {message && (
          <motion.div key={message} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-8 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
            <div className="px-2 py-1 bg-white/90 backdrop-blur-sm rounded-lg text-xs text-gray-700 shadow-lg">
              {message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="relative flex items-center justify-center"
        style={{ width: size + 20, height: size + 20 }}
        animate={isStatic ? {} : { scale: [1, 1.05, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {/* Glow ring */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: `radial-gradient(circle, ${color}40 0%, transparent 70%)`, filter: "blur(10px)" }}
          animate={isActive ? { scale: [1, 1.4, 1], opacity: [0.6, 0.3, 0.6] } : {}}
          transition={{ duration: 1.5, repeat: Infinity }}
        />

        {/* Main orb */}
        <motion.div
          className="relative rounded-full"
          style={{
            width: size,
            height: size,
            background: `linear-gradient(135deg, ${color} 0%, ${color}CC 100%)`,
            boxShadow: `0 0 ${size / 2}px ${color}66`,
          }}
          animate={
            isProcessing
              ? { rotate: 360 }
              : isActive
              ? { scale: [1, 1.15, 1] }
              : {}
          }
          transition={
            isProcessing
              ? { duration: 2, repeat: Infinity, ease: "linear" }
              : { duration: 0.8, repeat: Infinity }
          }
        >
          {/* Shine */}
          <motion.div
            className="absolute top-1/4 left-1/4 w-1/3 h-1/3 rounded-full bg-white/40"
            style={{ filter: "blur(4px)" }}
          />

          {/* Particles for active states */}
          <AnimatePresence>
            {isActive && !isStatic && (
              <>
                {[0, 120, 240].map((angle, i) => (
                  <motion.div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                      width: size / 6,
                      height: size / 6,
                      background: color,
                      top: "50%",
                      left: "50%",
                    }}
                    initial={{ scale: 0, x: 0, y: 0 }}
                    animate={{
                      scale: [0, 1, 0],
                      x: Math.cos((angle * Math.PI) / 180) * size,
                      y: Math.sin((angle * Math.PI) / 180) * size,
                    }}
                    transition={{
                      duration: 1.5,
                      delay: i * 0.2,
                      repeat: Infinity,
                      repeatDelay: 0.5,
                    }}
                  />
                ))}
              </>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}
