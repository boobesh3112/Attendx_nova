import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { AssistantState, AnimLevel } from "../../utils/aiCompanion";

interface FemaleAssistantProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  pinFilled?: number;
  compact?: boolean;
  className?: string;
}

const MOUTHS: Record<string, string> = {
  smile: "M 56 120 Q 80 130 104 120",
  bigSmile: "M 50 118 Q 80 136 110 118",
  neutral: "M 62 121 Q 80 123 98 121",
  shy: "M 58 119 Q 80 127 102 119",
  surprised: "M 68 116 Q 80 128 92 116",
};

type ExpressionConfig = {
  eyeScaleY: number;
  pupilX: number;
  pupilY: number;
  mouth: keyof typeof MOUTHS;
  browsY: number;
  blushOpacity: number;
  showSparkles: boolean;
  showHearts: boolean;
};

const EXPRESSIONS: Record<AssistantState, ExpressionConfig> = {
  idle: { eyeScaleY: 1, pupilX: 0, pupilY: 0, mouth: "smile", browsY: 0, blushOpacity: 0.5, showSparkles: false, showHearts: false },
  curious: { eyeScaleY: 1.15, pupilX: -4, pupilY: -2, mouth: "shy", browsY: -4, blushOpacity: 0.55, showSparkles: false, showHearts: false },
  attentive: { eyeScaleY: 1.05, pupilX: 2, pupilY: 1, mouth: "smile", browsY: -2, blushOpacity: 0.6, showSparkles: false, showHearts: false },
  hiding: { eyeScaleY: 0.05, pupilX: 0, pupilY: 0, mouth: "neutral", browsY: 0, blushOpacity: 0.75, showSparkles: false, showHearts: false },
  watching: { eyeScaleY: 1.25, pupilX: 0, pupilY: 3, mouth: "bigSmile", browsY: -5, blushOpacity: 0.55, showSparkles: false, showHearts: false },
  excited: { eyeScaleY: 1.3, pupilX: 0, pupilY: 4, mouth: "bigSmile", browsY: -7, blushOpacity: 0.7, showSparkles: false, showHearts: true },
  anticipating: { eyeScaleY: 1.2, pupilX: 0, pupilY: 0, mouth: "surprised", browsY: -3, blushOpacity: 0.5, showSparkles: false, showHearts: false },
  success: { eyeScaleY: 0.08, pupilX: 0, pupilY: 0, mouth: "bigSmile", browsY: -6, blushOpacity: 0.9, showSparkles: true, showHearts: true },
  celebrating: { eyeScaleY: 0.08, pupilX: 0, pupilY: 0, mouth: "bigSmile", browsY: -7, blushOpacity: 0.95, showSparkles: true, showHearts: true },
  confused: { eyeScaleY: 0.9, pupilX: 3, pupilY: 2, mouth: "neutral", browsY: 2, blushOpacity: 0.3, showSparkles: false, showHearts: false },
  concerned: { eyeScaleY: 0.85, pupilX: 0, pupilY: 2, mouth: "neutral", browsY: 4, blushOpacity: 0.25, showSparkles: false, showHearts: false },
  waving: { eyeScaleY: 0.08, pupilX: 0, pupilY: 0, mouth: "bigSmile", browsY: -6, blushOpacity: 0.85, showSparkles: true, showHearts: true },
  thinking: { eyeScaleY: 0.95, pupilX: 4, pupilY: -2, mouth: "shy", browsY: 3, blushOpacity: 0.4, showSparkles: false, showHearts: false },
  processing: { eyeScaleY: 1, pupilX: 0, pupilY: 0, mouth: "shy", browsY: 2, blushOpacity: 0.45, showSparkles: false, showHearts: false },
};

const MESSAGES: Partial<Record<AssistantState, string[]>> = {
  idle: ["Hi there! 👋", "Welcome~", "Ready to help! ✨"],
  success: ["Amazing! 🎉", "You did it! 💜", "Perfect! ✨"],
  confused: ["Hmm... 🤔", "Let's try again~"],
  concerned: ["You've got this! 💙", "Don't worry! 🌸"],
  thinking: ["Let me think... 💭", "Processing..."],
};

export function FemaleAssistant({
  state,
  message,
  animLevel = "high",
  compact = false,
  className = "",
}: FemaleAssistantProps) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [displayMessage, setDisplayMessage] = useState<string | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expr = EXPRESSIONS[state];
  const isStatic = animLevel === "off";
  const width = compact ? 120 : 180;
  const height = compact ? 140 : 220;

  const scheduleBlink = useCallback(() => {
    if (isStatic) return;
    const delay = 2200 + Math.random() * 4000;
    blinkTimerRef.current = setTimeout(() => {
      if (expr.eyeScaleY > 0.5) {
        setIsBlinking(true);
        setTimeout(() => setIsBlinking(false), 180);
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
          <motion.div key={displayMessage} initial={{ opacity: 0, y: 8, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.85 }} transition={{ duration: 0.25 }} className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
            <div className="relative px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-2xl text-sm text-purple-700 shadow-lg border border-purple-100 font-medium">
              {displayMessage}
              <div className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-0 h-0" style={{ borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderTop: "8px solid rgba(255,255,255,0.95)" }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div animate={isStatic ? {} : { y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, repeatType: "mirror" }}>
        <svg viewBox="0 0 180 220" width={width} height={height} xmlns="http://www.w3.org/2000/svg" style={{ overflow: "visible" }}>
          <ellipse cx="90" cy="215" rx="50" ry="7" fill="rgba(139,92,246,0.25)" style={{ filter: "blur(5px)" }} />
          <g transform="translate(90, 195)"><ellipse cx="0" cy="0" rx="42" ry="28" fill="#4C1D95" /><ellipse cx="0" cy="-5" rx="42" ry="20" fill="#5B21B6" /><path d="M -20 -10 Q 0 -20 20 -10" stroke="#7C3AED" strokeWidth="3" fill="none" strokeLinecap="round" /><line x1="0" y1="-18" x2="0" y2="8" stroke="#A78BFA" strokeWidth="2" /></g>
          <rect x="75" y="160" width="30" height="22" rx="12" fill="#FFD5B7" />
          <path d="M 25 85 Q 10 70 8 50 Q 8 25 25 15 Q 40 8 60 10" stroke="#2D1470" strokeWidth="22" fill="none" strokeLinecap="round" />
          <path d="M 155 85 Q 170 70 172 50 Q 172 25 155 15 Q 140 8 120 10" stroke="#2D1470" strokeWidth="22" fill="none" strokeLinecap="round" />
          <ellipse cx="90" cy="100" rx="64" ry="68" fill="#FFD5B7" />
          <path d="M 25 80 Q 15 50 20 28 Q 30 8 55 3 Q 75 0 90 0 Q 105 0 125 3 Q 150 8 160 28 Q 165 50 155 80" fill="#2D1470" />
          <path d="M 30 28 Q 40 60 50 75" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
          <path d="M 90 0 Q 90 42 90 62" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
          <path d="M 150 28 Q 140 60 130 75" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
          <ellipse cx="22" cy="102" rx="10" ry="13" fill="#FFCBA8" />
          <ellipse cx="158" cy="102" rx="10" ry="13" fill="#FFCBA8" />
          <motion.g initial={{ opacity: 0.5 }} animate={{ opacity: expr.blushOpacity }} transition={{ duration: 0.4 }}>
            <ellipse cx="42" cy="118" rx="14" ry="8" fill="#FFB3C6" style={{ filter: "blur(2.5px)" }} />
            <ellipse cx="138" cy="118" rx="14" ry="8" fill="#FFB3C6" style={{ filter: "blur(2.5px)" }} />
          </motion.g>
          <motion.g initial={{ translateY: 0 }} animate={{ translateY: expr.browsY }} transition={{ duration: 0.35 }}>
            <path d="M 54 75 Q 66 70 78 73" stroke="#2D1470" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 102 73 Q 114 70 126 75" stroke="#2D1470" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </motion.g>
          <g transform="translate(66, 98)">
            <motion.ellipse initial={{ ry: 16 }} cx="0" cy="0" rx="15" animate={{ ry: 16 * eyeHeight }} transition={{ duration: isBlinking ? 0.08 : 0.35 }} fill="white" />
            <motion.ellipse initial={{ cx: 0, cy: 0, ry: 11 }} cx="0" cy="0" rx="10" animate={{ ry: 11 * Math.min(eyeHeight, 1), cx: expr.pupilX, cy: expr.pupilY }} transition={{ duration: 0.35 }} fill="#C4B5FD" />
            <motion.circle initial={{ cx: 0, cy: 0, r: 6 }} animate={{ cx: expr.pupilX * 0.8, cy: expr.pupilY * 0.8, r: 6 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="#7C3AED" />
            <motion.circle initial={{ cx: -4, cy: -5, r: 3.5 }} animate={{ cx: expr.pupilX * 0.5 - 4, cy: expr.pupilY * 0.5 - 5, r: 3.5 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="white" />
          </g>
          <g transform="translate(114, 98)">
            <motion.ellipse initial={{ ry: 16 }} cx="0" cy="0" rx="15" animate={{ ry: 16 * eyeHeight }} transition={{ duration: isBlinking ? 0.08 : 0.35 }} fill="white" />
            <motion.ellipse initial={{ cx: 0, cy: 0, ry: 11 }} cx="0" cy="0" rx="10" animate={{ ry: 11 * Math.min(eyeHeight, 1), cx: expr.pupilX, cy: expr.pupilY }} transition={{ duration: 0.35 }} fill="#C4B5FD" />
            <motion.circle initial={{ cx: 0, cy: 0, r: 6 }} animate={{ cx: expr.pupilX * 0.8, cy: expr.pupilY * 0.8, r: 6 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="#7C3AED" />
            <motion.circle initial={{ cx: -4, cy: -5, r: 3.5 }} animate={{ cx: expr.pupilX * 0.5 - 4, cy: expr.pupilY * 0.5 - 5, r: 3.5 * Math.min(eyeHeight, 1) }} transition={{ duration: 0.35 }} fill="white" />
          </g>
          <ellipse cx="90" cy="122" rx="3.5" ry="2.5" fill="rgba(200,120,80,0.3)" />
          <motion.path d={MOUTHS.smile} animate={{ d: MOUTHS[expr.mouth] }} transition={{ duration: 0.4 }} stroke="#D08090" strokeWidth="3" fill="none" strokeLinecap="round" />
          <AnimatePresence>
            {eyeHeight < 0.15 && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <path d="M 52 98 Q 66 90 80 98" stroke="#D08090" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M 100 98 Q 114 90 128 98" stroke="#D08090" strokeWidth="3" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {expr.showHearts && !isStatic && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[{x:20,y:30},{x:160,y:25}].map((h, i) => (
                  <motion.path key={i} d={`M ${h.x+10} ${h.y+8} Q ${h.x+10} ${h.y+4} ${h.x+7} ${h.y+2} Q ${h.x} ${h.y-1} ${h.x} ${h.y+4} Q ${h.x} ${h.y-1} ${h.x-7} ${h.y+2} Q ${h.x-10} ${h.y+4} ${h.x-10} ${h.y+8} Q ${h.x-10} ${h.y+14} ${h.x} ${h.y+22} Q ${h.x+10} ${h.y+14} ${h.x+10} ${h.y+8} Z`} fill="#F9A8D4" opacity="0.85" initial={{ scale: 0, y: 0 }} animate={{ scale: [0, 0.9, 0.8, 0.9], opacity: [0, 0.9, 0.7, 0], y: [0, -40, -60, -80] }} transition={{ duration: 2, delay: i * 0.15, repeat: Infinity, repeatDelay: 1 }} />
                ))}
              </motion.g>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {expr.showSparkles && !isStatic && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[{x:20,y:20},{x:160,y:15},{x:15,y:85},{x:165,y:80}].map((s, i) => (
                  <motion.g key={i} initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1], opacity: [0, 1, 0.7], rotate: [0, 180, 360] }} transition={{ duration: 1.5, delay: i * 0.1, repeat: Infinity, repeatDelay: 0.5 }} style={{ transformOrigin: `${s.x}px ${s.y}px` }}>
                    <path d={`M ${s.x} ${s.y-9} L ${s.x+2.5} ${s.y-2.5} L ${s.x+9} ${s.y} L ${s.x+2.5} ${s.y+2.5} L ${s.x} ${s.y+9} L ${s.x-2.5} ${s.y+2.5} L ${s.x-9} ${s.y} L ${s.x-2.5} ${s.y-2.5} Z`} fill={i % 2 === 0 ? "#FCD34D" : "#F9A8D4"} opacity="0.9" />
                  </motion.g>
                ))}
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </motion.div>
    </div>
  );
}
