import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { AssistantState, AnimLevel } from "../../utils/aiCompanion";

interface MaleAssistantProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  pinFilled?: number;
  compact?: boolean;
  className?: string;
}

const MOUTHS: Record<string, string> = {
  smile: "M 56 120 Q 80 128 104 120",
  bigSmile: "M 50 118 Q 80 134 110 118",
  neutral: "M 62 121 Q 80 122 98 121",
  thinking: "M 58 119 Q 80 125 102 119",
  surprised: "M 68 116 Q 80 126 92 116",
};

type ExpressionConfig = {
  eyeScaleY: number;
  pupilX: number;
  pupilY: number;
  mouth: keyof typeof MOUTHS;
  browsY: number;
  showSparkles: boolean;
  showThinking: boolean;
};

const EXPRESSIONS: Record<AssistantState, ExpressionConfig> = {
  idle: { eyeScaleY: 1, pupilX: 0, pupilY: 0, mouth: "smile", browsY: 0, showSparkles: false, showThinking: false },
  curious: { eyeScaleY: 1.1, pupilX: -3, pupilY: -2, mouth: "smile", browsY: -3, showSparkles: false, showThinking: false },
  attentive: { eyeScaleY: 1.05, pupilX: 2, pupilY: 1, mouth: "smile", browsY: -2, showSparkles: false, showThinking: false },
  hiding: { eyeScaleY: 0.05, pupilX: 0, pupilY: 0, mouth: "neutral", browsY: 0, showSparkles: false, showThinking: false },
  watching: { eyeScaleY: 1.2, pupilX: 0, pupilY: 3, mouth: "bigSmile", browsY: -4, showSparkles: false, showThinking: false },
  excited: { eyeScaleY: 1.25, pupilX: 0, pupilY: 4, mouth: "bigSmile", browsY: -6, showSparkles: true, showThinking: false },
  anticipating: { eyeScaleY: 1.15, pupilX: 0, pupilY: 0, mouth: "surprised", browsY: -3, showSparkles: false, showThinking: false },
  success: { eyeScaleY: 0.08, pupilX: 0, pupilY: 0, mouth: "bigSmile", browsY: -5, showSparkles: true, showThinking: false },
  celebrating: { eyeScaleY: 0.08, pupilX: 0, pupilY: 0, mouth: "bigSmile", browsY: -6, showSparkles: true, showThinking: false },
  confused: { eyeScaleY: 0.9, pupilX: 3, pupilY: 2, mouth: "neutral", browsY: 2, showSparkles: false, showThinking: true },
  concerned: { eyeScaleY: 0.85, pupilX: 0, pupilY: 2, mouth: "neutral", browsY: 4, showSparkles: false, showThinking: true },
  waving: { eyeScaleY: 0.08, pupilX: 0, pupilY: 0, mouth: "bigSmile", browsY: -5, showSparkles: true, showThinking: false },
  thinking: { eyeScaleY: 0.95, pupilX: 4, pupilY: -2, mouth: "thinking", browsY: 3, showSparkles: false, showThinking: true },
  processing: { eyeScaleY: 1, pupilX: 0, pupilY: 0, mouth: "thinking", browsY: 2, showSparkles: false, showThinking: true },
};

const MESSAGES: Partial<Record<AssistantState, string[]>> = {
  idle: ["Hello! 👋", "Ready to assist!", "How can I help?"],
  success: ["Great job! 🎉", "Success! ✓", "Well done!"],
  confused: ["Let me think... 🤔", "Hmm, try again"],
  concerned: ["Need help? 💡", "Let's solve this"],
  thinking: ["Processing... 💭", "Let me think..."],
};

export function MaleAssistant({
  state,
  message,
  animLevel = "high",
  compact = false,
  className = "",
}: MaleAssistantProps) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [headTilt, setHeadTilt] = useState(0);
  const [displayMessage, setDisplayMessage] = useState<string | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expr = EXPRESSIONS[state];
  const isStatic = animLevel === "off";
  const width = compact ? 140 : 200;
  const height = compact ? 160 : 240;

  const scheduleBlink = useCallback(() => {
    if (isStatic) return;
    const delay = 2500 + Math.random() * 3500;
    blinkTimerRef.current = setTimeout(() => {
      if (expr.eyeScaleY > 0.5) {
        setIsBlinking(true);
        setTimeout(() => setIsBlinking(false), 150);
      }
      scheduleBlink();
    }, delay);
  }, [isStatic, expr.eyeScaleY]);

  useEffect(() => {
    scheduleBlink();
    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    };
  }, [scheduleBlink]);

  useEffect(() => {
    if (message) {
      setDisplayMessage(message);
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
      msgTimerRef.current = setTimeout(() => setDisplayMessage(null), 3500);
    } else {
      const msgs = MESSAGES[state];
      if (msgs && !isStatic) {
        const picked = msgs[Math.floor(Math.random() * msgs.length)];
        setDisplayMessage(picked);
        if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
        msgTimerRef.current = setTimeout(() => setDisplayMessage(null), 3200);
      }
    }
    return () => {
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    };
  }, [state, message, isStatic]);

  const eyeHeight = isBlinking ? 0.04 : expr.eyeScaleY;

  return (
    <div className={`flex flex-col items-center relative select-none ${className}`}>
      <AnimatePresence>
        {displayMessage && (
          <motion.div
            key={displayMessage}
            initial={{ opacity: 0, y: 8, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.85 }}
            transition={{ duration: 0.25 }}
            className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap"
          >
            <div className="relative px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-2xl text-sm text-blue-700 shadow-lg border border-blue-100 font-medium">
              {displayMessage}
              <div className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-0 h-0" style={{ borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderTop: "8px solid rgba(255,255,255,0.95)" }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div animate={isStatic ? {} : { y: [0, -4, 0], rotate: headTilt }} transition={{ duration: 3, repeat: Infinity, repeatType: "mirror" }} className="relative">
        <svg viewBox="0 0 200 240" width={width} height={height} xmlns="http://www.w3.org/2000/svg" style={{ overflow: "visible" }}>
          <ellipse cx="100" cy="230" rx="55" ry="8" fill="rgba(59,130,246,0.2)" style={{ filter: "blur(5px)" }} />

          {/* Body */}
          <g transform="translate(100, 210)">
            <ellipse cx="0" cy="0" rx="45" ry="30" fill="#1E40AF" />
            <ellipse cx="0" cy="-8" rx="45" ry="22" fill="#2563EB" />
            <path d="M -22 -12 Q 0 -22 22 -12" stroke="#3B82F6" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <rect x="-3" y="-18" width="6" height="25" rx="3" fill="#60A5FA" opacity="0.8" />
          </g>

          {/* Neck */}
          <rect x="85" y="175" width="30" height="23" rx="12" fill="#FBBF24" />

          {/* Hair (back) */}
          <path d="M 32 85 Q 18 60 22 35 Q 30 12 55 8" stroke="#1F2937" strokeWidth="20" fill="none" strokeLinecap="round" />
          <path d="M 168 85 Q 182 60 178 35 Q 170 12 145 8" stroke="#1F2937" strokeWidth="20" fill="none" strokeLinecap="round" />

          {/* Face */}
          <circle cx="100" cy="105" r="65" fill="#FBBF24" />
          <ellipse cx="100" cy="120" rx="62" ry="48" fill="rgba(251,146,60,0.1)" />

          {/* Hair (front) */}
          <path d="M 32 85 Q 25 55 32 30 Q 45 10 70 5 Q 85 2 100 2 Q 115 2 130 5 Q 155 10 168 30 Q 175 55 168 85" fill="#1F2937" />
          <path d="M 32 30 Q 42 62 55 78 Q 65 88 75 92" fill="#374151" stroke="#1F2937" strokeWidth="1.5" />
          <path d="M 70 5 Q 78 45 85 65 Q 90 78 95 83" fill="#374151" stroke="#1F2937" strokeWidth="1.5" />
          <path d="M 130 5 Q 122 45 115 65 Q 110 78 105 83" fill="#374151" stroke="#1F2937" strokeWidth="1.5" />
          <path d="M 168 30 Q 158 62 145 78 Q 135 88 125 92" fill="#374151" stroke="#1F2937" strokeWidth="1.5" />
          <path d="M 60 8 Q 80 4 100 6" stroke="rgba(107,114,128,0.3)" strokeWidth="3.5" fill="none" strokeLinecap="round" />

          {/* Ears */}
          <ellipse cx="30" cy="108" rx="11" ry="14" fill="#F59E0B" />
          <ellipse cx="170" cy="108" rx="11" ry="14" fill="#F59E0B" />

          {/* Eyebrows */}
          <motion.g initial={{ translateY: 0 }} animate={{ translateY: expr.browsY }} transition={{ duration: 0.35 }}>
            <path d="M 58 80 Q 70 76 82 78" stroke="#1F2937" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 118 78 Q 130 76 142 80" stroke="#1F2937" strokeWidth="4" fill="none" strokeLinecap="round" />
          </motion.g>

          {/* Eyes */}
          <g transform="translate(70, 102)">
            <motion.ellipse initial={{ ry: 17 }} cx="0" cy="0" rx="16" animate={{ ry: 17 * eyeHeight }} transition={{ duration: isBlinking ? 0.08 : 0.35 }} fill="white" />
            <motion.ellipse initial={{ cx: 0, cy: 0, ry: 12 }} cx="0" cy="0" rx="11" animate={{ ry: 12 * Math.min(eyeHeight, 1), cx: expr.pupilX, cy: expr.pupilY }} transition={{ duration: 0.35 }} fill="#3B82F6" />
            <motion.circle initial={{ cx: 0, cy: 0, r: 7 }} animate={{ cx: expr.pupilX * 0.8, cy: expr.pupilY * 0.8, r: 7 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="#1E3A8A" />
            <motion.circle initial={{ cx: -4, cy: -5, r: 4 }} animate={{ cx: expr.pupilX * 0.5 - 4, cy: expr.pupilY * 0.5 - 5, r: 4 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="white" />
          </g>
          <g transform="translate(130, 102)">
            <motion.ellipse initial={{ ry: 17 }} cx="0" cy="0" rx="16" animate={{ ry: 17 * eyeHeight }} transition={{ duration: isBlinking ? 0.08 : 0.35 }} fill="white" />
            <motion.ellipse initial={{ cx: 0, cy: 0, ry: 12 }} cx="0" cy="0" rx="11" animate={{ ry: 12 * Math.min(eyeHeight, 1), cx: expr.pupilX, cy: expr.pupilY }} transition={{ duration: 0.35 }} fill="#3B82F6" />
            <motion.circle initial={{ cx: 0, cy: 0, r: 7 }} animate={{ cx: expr.pupilX * 0.8, cy: expr.pupilY * 0.8, r: 7 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="#1E3A8A" />
            <motion.circle initial={{ cx: -4, cy: -5, r: 4 }} animate={{ cx: expr.pupilX * 0.5 - 4, cy: expr.pupilY * 0.5 - 5, r: 4 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="white" />
          </g>

          {/* Nose */}
          <ellipse cx="100" cy="127" rx="4" ry="3" fill="rgba(217,119,6,0.3)" />

          {/* Mouth */}
          <motion.path d={MOUTHS.smile} animate={{ d: MOUTHS[expr.mouth] }} transition={{ duration: 0.4 }} stroke="#B45309" strokeWidth="3.5" fill="none" strokeLinecap="round" />

          {/* Happy squint */}
          <AnimatePresence>
            {eyeHeight < 0.15 && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <path d="M 56 102 Q 70 95 84 102" stroke="#B45309" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M 116 102 Q 130 95 144 102" stroke="#B45309" strokeWidth="3" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* Sparkles */}
          <AnimatePresence>
            {expr.showSparkles && !isStatic && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[{x:25,y:25},{x:175,y:20},{x:20,y:90},{x:180,y:85}].map((s, i) => (
                  <motion.g key={i} initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1, 0.9, 1], opacity: [0, 1, 0.9, 1, 0.7], rotate: [0, 180, 360] }} transition={{ duration: 1.5, delay: i * 0.1, repeat: Infinity, repeatDelay: 0.5 }} style={{ transformOrigin: `${s.x}px ${s.y}px` }}>
                    <path d={`M ${s.x} ${s.y - 9} L ${s.x + 2.5} ${s.y - 2.5} L ${s.x + 9} ${s.y} L ${s.x + 2.5} ${s.y + 2.5} L ${s.x} ${s.y + 9} L ${s.x - 2.5} ${s.y + 2.5} L ${s.x - 9} ${s.y} L ${s.x - 2.5} ${s.y - 2.5} Z`} fill={i % 2 === 0 ? "#FCD34D" : "#60A5FA"} opacity="0.9" />
                  </motion.g>
                ))}
              </motion.g>
            )}
          </AnimatePresence>

          {/* Thinking indicator */}
          <AnimatePresence>
            {expr.showThinking && !isStatic && (
              <motion.g initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <circle cx="160" cy="50" r="4" fill="#9CA3AF" opacity="0.7">
                  <animate attributeName="opacity" values="0.3;0.7;0.3" dur="1.5s" repeatCount="indefinite" />
                </circle>
                <circle cx="172" cy="45" r="5" fill="#9CA3AF" opacity="0.7">
                  <animate attributeName="opacity" values="0.3;0.7;0.3" dur="1.5s" begin="0.2s" repeatCount="indefinite" />
                </circle>
                <circle cx="182" cy="38" r="6" fill="#9CA3AF" opacity="0.7">
                  <animate attributeName="opacity" values="0.3;0.7;0.3" dur="1.5s" begin="0.4s" repeatCount="indefinite" />
                </circle>
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </motion.div>
    </div>
  );
}
