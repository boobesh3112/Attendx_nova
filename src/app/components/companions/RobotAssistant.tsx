import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { AssistantState, AnimLevel } from "../../utils/aiCompanion";

interface RobotAssistantProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  compact?: boolean;
  className?: string;
}

const MESSAGES: Partial<Record<AssistantState, string[]>> = {
  idle: ["System Ready 🤖", "Online"],
  success: ["Task Complete ✓", "Success"],
  thinking: ["Processing... ⚙️", "Computing..."],
};

export function RobotAssistant({
  state,
  message,
  animLevel = "high",
  compact = false,
  className = "",
}: RobotAssistantProps) {
  const [displayMessage, setDisplayMessage] = useState<string | null>(null);
  const isStatic = animLevel === "off";
  const width = compact ? 100 : 150;
  const height = compact ? 120 : 180;

  useEffect(() => {
    if (message) {
      setDisplayMessage(message);
      const timer = setTimeout(() => setDisplayMessage(null), 3500);
      return () => clearTimeout(timer);
    } else {
      const msgs = MESSAGES[state];
      if (msgs && !isStatic) {
        setDisplayMessage(msgs[Math.floor(Math.random() * msgs.length)]);
        const timer = setTimeout(() => setDisplayMessage(null), 3200);
        return () => clearTimeout(timer);
      }
    }
  }, [state, message, isStatic]);

  const isActive = ["success", "excited", "celebrating"].includes(state);
  const isProcessing = ["thinking", "processing"].includes(state);

  return (
    <div className={`flex flex-col items-center relative select-none ${className}`}>
      <AnimatePresence>
        {displayMessage && (
          <motion.div key={displayMessage} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-10 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
            <div className="px-3 py-1.5 bg-cyan-500/90 backdrop-blur-sm rounded-lg text-xs text-white shadow-lg font-mono">
              {displayMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div animate={isStatic ? {} : { y: [0, -3, 0] }} transition={{ duration: 2.5, repeat: Infinity }}>
        <svg viewBox="0 0 150 180" width={width} height={height} xmlns="http://www.w3.org/2000/svg" style={{ overflow: "visible" }}>
          <ellipse cx="75" cy="175" rx="40" ry="6" fill="rgba(6,182,212,0.2)" style={{ filter: "blur(4px)" }} />

          {/* Body */}
          <rect x="45" y="100" width="60" height="70" rx="8" fill="#0E7490" />
          <rect x="47" y="102" width="56" height="66" rx="6" fill="#06B6D4" />
          <circle cx="75" cy="135" r="15" fill="#67E8F9" opacity="0.3" />

          {/* Head */}
          <rect x="50" y="40" width="50" height="55" rx="8" fill="#0E7490" />
          <rect x="52" y="42" width="46" height="51" rx="6" fill="#06B6D4" />

          {/* Antenna */}
          <line x1="75" y1="40" x2="75" y2="25" stroke="#06B6D4" strokeWidth="3" />
          <motion.circle cx="75" cy="22" r="5" fill="#67E8F9" animate={isActive ? { scale: [1, 1.3, 1], opacity: [1, 0.7, 1] } : {}} transition={{ duration: 0.8, repeat: Infinity }} />

          {/* Eyes */}
          <motion.rect x="58" y="55" width="12" height="18" rx="2" fill={isActive ? "#10B981" : isProcessing ? "#F59E0B" : "#67E8F9"} animate={!isStatic ? { opacity: [1, 0.4, 1] } : {}} transition={{ duration: 1.5, repeat: Infinity }} />
          <motion.rect x="80" y="55" width="12" height="18" rx="2" fill={isActive ? "#10B981" : isProcessing ? "#F59E0B" : "#67E8F9"} animate={!isStatic ? { opacity: [1, 0.4, 1] } : {}} transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }} />

          {/* Mouth/Display */}
          <rect x="60" y="78" width="30" height="8" rx="2" fill="#0E7490" />
          {isActive && <motion.rect x="62" y="80" width="26" height="4" rx="1" fill="#10B981" initial={{ scaleX: 0 }} animate={{ scaleX: [0, 1, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />}

          {/* Arms */}
          <rect x="30" y="110" width="15" height="40" rx="4" fill="#06B6D4" />
          <rect x="105" y="110" width="15" height="40" rx="4" fill="#06B6D4" />

          {/* Processing indicator */}
          <AnimatePresence>
            {isProcessing && !isStatic && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[0, 1, 2].map((i) => (
                  <motion.circle key={i} cx={65 + i * 10} cy="135" r="3" fill="#F59E0B" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, delay: i * 0.2, repeat: Infinity }} />
                ))}
              </motion.g>
            )}
          </AnimatePresence>

          {/* Success sparkles */}
          <AnimatePresence>
            {isActive && !isStatic && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[{x:30,y:50},{x:120,y:45},{x:25,y:120}].map((s, i) => (
                  <motion.circle key={i} cx={s.x} cy={s.y} r="4" fill="#10B981" initial={{ scale: 0 }} animate={{ scale: [0, 1.5, 0], opacity: [0, 1, 0] }} transition={{ duration: 1, delay: i * 0.2, repeat: Infinity, repeatDelay: 1 }} />
                ))}
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </motion.div>
    </div>
  );
}
