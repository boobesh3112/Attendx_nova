import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

export type AssistantState =
  | "idle"
  | "curious"
  | "attentive"
  | "hiding"
  | "watching"
  | "excited"
  | "anticipating"
  | "success"
  | "celebrating"
  | "confused"
  | "concerned"
  | "waving";

export type AnimLevel = "off" | "balanced" | "high";

interface HinataAssistantProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  pinFilled?: number;
  compact?: boolean;
}

// Mouth paths for different expressions
const MOUTHS: Record<string, string> = {
  smile: "M 56 120 Q 80 130 104 120",
  bigSmile: "M 50 118 Q 80 136 110 118",
  grin: "M 46 116 Q 80 142 114 116",
  neutral: "M 62 121 Q 80 123 98 121",
  shy: "M 58 119 Q 80 127 102 119",
  sad: "M 58 125 Q 80 117 102 125",
  worried: "M 54 126 Q 80 118 106 126",
  surprised: "M 68 116 Q 80 128 92 116",
};

type ExpressionConfig = {
  eyeScaleY: number;
  leftPupilX: number;
  leftPupilY: number;
  rightPupilX: number;
  rightPupilY: number;
  mouth: keyof typeof MOUTHS;
  leftBrowY: number;
  rightBrowY: number;
  blushOpacity: number;
  showHands: boolean;
  showSweat: boolean;
  showHearts: boolean;
  showSparkles: boolean;
};

const EXPRESSIONS: Record<AssistantState, ExpressionConfig> = {
  idle: {
    eyeScaleY: 1, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "smile", leftBrowY: 0, rightBrowY: 0, blushOpacity: 0.5,
    showHands: false, showSweat: false, showHearts: false, showSparkles: false,
  },
  curious: {
    eyeScaleY: 1.15, leftPupilX: -4, leftPupilY: -2, rightPupilX: -4, rightPupilY: -2,
    mouth: "shy", leftBrowY: -4, rightBrowY: -2, blushOpacity: 0.55,
    showHands: false, showSweat: false, showHearts: false, showSparkles: false,
  },
  attentive: {
    eyeScaleY: 1.05, leftPupilX: 2, leftPupilY: 1, rightPupilX: 2, rightPupilY: 1,
    mouth: "smile", leftBrowY: -2, rightBrowY: -2, blushOpacity: 0.6,
    showHands: false, showSweat: false, showHearts: false, showSparkles: false,
  },
  hiding: {
    eyeScaleY: 0.05, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "neutral", leftBrowY: 0, rightBrowY: 0, blushOpacity: 0.75,
    showHands: true, showSweat: false, showHearts: false, showSparkles: false,
  },
  watching: {
    eyeScaleY: 1.25, leftPupilX: 0, leftPupilY: 3, rightPupilX: 0, rightPupilY: 3,
    mouth: "bigSmile", leftBrowY: -5, rightBrowY: -5, blushOpacity: 0.55,
    showHands: false, showSweat: false, showHearts: false, showSparkles: false,
  },
  excited: {
    eyeScaleY: 1.3, leftPupilX: 0, leftPupilY: 4, rightPupilX: 0, rightPupilY: 4,
    mouth: "grin", leftBrowY: -7, rightBrowY: -7, blushOpacity: 0.7,
    showHands: false, showSweat: false, showHearts: true, showSparkles: false,
  },
  anticipating: {
    eyeScaleY: 1.2, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "surprised", leftBrowY: -3, rightBrowY: -3, blushOpacity: 0.5,
    showHands: false, showSweat: false, showHearts: false, showSparkles: false,
  },
  success: {
    eyeScaleY: 0.08, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "grin", leftBrowY: -6, rightBrowY: -6, blushOpacity: 0.9,
    showHands: false, showSweat: false, showHearts: true, showSparkles: true,
  },
  celebrating: {
    eyeScaleY: 0.08, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "grin", leftBrowY: -7, rightBrowY: -7, blushOpacity: 0.95,
    showHands: false, showSweat: false, showHearts: true, showSparkles: true,
  },
  confused: {
    eyeScaleY: 0.9, leftPupilX: 3, leftPupilY: 2, rightPupilX: 3, rightPupilY: 2,
    mouth: "sad", leftBrowY: -4, rightBrowY: 3, blushOpacity: 0.3,
    showHands: false, showSweat: true, showHearts: false, showSparkles: false,
  },
  concerned: {
    eyeScaleY: 0.85, leftPupilX: 0, leftPupilY: 2, rightPupilX: 0, rightPupilY: 2,
    mouth: "worried", leftBrowY: 5, rightBrowY: 5, blushOpacity: 0.25,
    showHands: false, showSweat: true, showHearts: false, showSparkles: false,
  },
  waving: {
    eyeScaleY: 0.08, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "bigSmile", leftBrowY: -6, rightBrowY: -6, blushOpacity: 0.85,
    showHands: false, showSweat: false, showHearts: true, showSparkles: true,
  },
};

const MESSAGES: Partial<Record<AssistantState, string[]>> = {
  idle: ["Hi there! 👋", "Welcome~", "Ready to help! ✨"],
  curious: ["What's your name? 🌸", "Getting to know you~"],
  hiding: ["I-I won't peek! 🙈", "Privacy first~ 💜"],
  watching: ["Looking good! ✨", "Almost there~"],
  success: ["Welcome back! 🎉", "Let's go! 💜", "Login successful! ✨"],
  celebrating: ["Yay! 🌸", "You're in! 💫"],
  confused: ["Hmm... try again! 💜", "That doesn't seem right~"],
  concerned: ["You can do it! 💙", "Don't give up~ 🌸"],
  waving: ["See you inside! 👋", "Bye bye~ 💜"],
};

// Particle positions
const HEART_POSITIONS = [
  { x: 15, y: 30, delay: 0, scale: 0.8 },
  { x: 145, y: 25, delay: 0.15, scale: 1 },
  { x: 25, y: 90, delay: 0.3, scale: 0.9 },
  { x: 140, y: 85, delay: 0.1, scale: 0.85 },
];

const SPARKLE_POSITIONS = [
  { x: 20, y: 20, delay: 0 },
  { x: 140, y: 15, delay: 0.1 },
  { x: 10, y: 80, delay: 0.2 },
  { x: 155, y: 70, delay: 0.15 },
  { x: 50, y: 10, delay: 0.05 },
  { x: 120, y: 25, delay: 0.25 },
];

export function HinataAssistant({
  state,
  message,
  animLevel = "high",
  pinFilled = 0,
  compact = false,
}: HinataAssistantProps) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [headTilt, setHeadTilt] = useState(0);
  const [breatheOffset, setBreatheOffset] = useState(0);
  const [displayMessage, setDisplayMessage] = useState<string | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expr = EXPRESSIONS[state];
  const isStatic = animLevel === "off";
  const isBalanced = animLevel === "balanced";

  // Responsive sizing
  const characterWidth = compact ? 120 : 180;
  const characterHeight = compact ? 140 : 220;

  // Random blinking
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

  // Idle head tilt
  useEffect(() => {
    if (isStatic || isBalanced) return;
    const scheduleHeadMove = () => {
      headTimerRef.current = setTimeout(() => {
        setHeadTilt((prev) => (prev === 0 ? (Math.random() > 0.5 ? 3 : -3) : 0));
        scheduleHeadMove();
      }, 3500 + Math.random() * 4000);
    };
    scheduleHeadMove();
    return () => {
      if (headTimerRef.current) clearTimeout(headTimerRef.current);
    };
  }, [isStatic, isBalanced]);

  // Breathing animation
  useEffect(() => {
    if (isStatic) return;
    const interval = setInterval(() => {
      setBreatheOffset((prev) => (prev + 0.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [isStatic]);

  // Message display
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
  const bounceAnim = state === "excited" && !isStatic;
  const breatheY = isStatic ? 0 : Math.sin((breatheOffset * Math.PI) / 180) * 2;

  return (
    <div className="flex flex-col items-center relative select-none">
      {/* Speech Bubble */}
      <AnimatePresence>
        {displayMessage && (
          <motion.div
            key={displayMessage}
            initial={{ opacity: 0, y: 8, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.85 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap"
          >
            <div className="relative px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-2xl text-sm text-purple-700 shadow-lg border border-purple-100 font-medium">
              {displayMessage}
              <div
                className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-0 h-0"
                style={{
                  borderLeft: "7px solid transparent",
                  borderRight: "7px solid transparent",
                  borderTop: "8px solid rgba(255,255,255,0.95)",
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Character Container */}
      <motion.div
        animate={
          isStatic
            ? {}
            : bounceAnim
            ? { y: [0, -12, 0, -8, 0], rotate: headTilt }
            : {
                y: breatheY,
                rotate: headTilt,
              }
        }
        transition={
          bounceAnim
            ? { duration: 0.5, ease: "easeInOut", repeat: 2 }
            : { duration: 0.05, ease: "linear" }
        }
        className="relative"
      >
        <svg
          viewBox="0 0 180 220"
          width={characterWidth}
          height={characterHeight}
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: "visible" }}
        >
          {/* Glow beneath character */}
          <ellipse
            cx="90"
            cy="215"
            rx="50"
            ry="7"
            fill="rgba(139,92,246,0.25)"
            style={{ filter: "blur(5px)" }}
          />

          {/* ── BODY ── */}
          <g transform="translate(90, 195)">
            {/* Jacket */}
            <ellipse cx="0" cy="0" rx="42" ry="28" fill="#4C1D95" />
            <ellipse cx="0" cy="-5" rx="42" ry="20" fill="#5B21B6" />
            {/* Collar detail */}
            <path d="M -20 -10 Q 0 -20 20 -10" stroke="#7C3AED" strokeWidth="3" fill="none" strokeLinecap="round" />
            {/* Zipper */}
            <line x1="0" y1="-18" x2="0" y2="8" stroke="#A78BFA" strokeWidth="2" />
            <circle cx="0" cy="-16" r="2.5" fill="#C4B5FD" />
          </g>

          {/* ── NECK ── */}
          <rect x="75" y="160" width="30" height="22" rx="12" fill="#FFD5B7" />

          {/* ── HAIR (back layer) ── */}
          <g>
            {/* Long back hair */}
            <path
              d="M 25 85 Q 10 70 8 50 Q 8 25 25 15 Q 40 8 60 10"
              stroke="#2D1470"
              strokeWidth="22"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M 155 85 Q 170 70 172 50 Q 172 25 155 15 Q 140 8 120 10"
              stroke="#2D1470"
              strokeWidth="22"
              fill="none"
              strokeLinecap="round"
            />
            {/* Long flowing strands */}
            <path
              d="M 15 100 Q 5 140 8 180"
              stroke="#2D1470"
              strokeWidth="18"
              fill="none"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M 165 100 Q 175 140 172 180"
              stroke="#2D1470"
              strokeWidth="18"
              fill="none"
              strokeLinecap="round"
              opacity="0.9"
            />
          </g>

          {/* ── FACE ── */}
          <ellipse cx="90" cy="100" rx="64" ry="68" fill="#FFD5B7" />
          {/* Face shading */}
          <ellipse cx="90" cy="115" rx="60" ry="50" fill="rgba(255,180,140,0.12)" />

          {/* ── HAIR (front layer) ── */}
          <g>
            {/* Top hair bulk */}
            <path
              d="M 25 80 Q 15 50 20 28 Q 30 8 55 3 Q 75 0 90 0 Q 105 0 125 3 Q 150 8 160 28 Q 165 50 155 80"
              fill="#2D1470"
            />
            {/* Side hair strands */}
            <path
              d="M 25 80 Q 18 95 15 115 Q 14 130 18 145"
              stroke="#2D1470"
              strokeWidth="20"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M 155 80 Q 162 95 165 115 Q 166 130 162 145"
              stroke="#2D1470"
              strokeWidth="20"
              fill="none"
              strokeLinecap="round"
            />
            {/* Front bangs - Hinata signature style */}
            <path d="M 30 28 Q 40 60 50 75 Q 58 85 68 88" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
            <path d="M 55 3 Q 62 40 70 58 Q 75 70 82 75" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
            <path d="M 90 0 Q 90 42 90 62 Q 90 72 90 78" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
            <path d="M 125 3 Q 118 40 110 58 Q 105 70 98 75" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
            <path d="M 150 28 Q 140 60 130 75 Q 122 85 112 88" fill="#3B0A7D" stroke="#2D1470" strokeWidth="1.5" />
            {/* Hair highlights */}
            <path d="M 60 6 Q 80 2 100 6" stroke="rgba(167,139,250,0.35)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 15 110 Q 12 130 15 145" stroke="rgba(167,139,250,0.25)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 165 110 Q 168 130 165 145" stroke="rgba(167,139,250,0.25)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>

          {/* ── EARS ── */}
          <ellipse cx="22" cy="102" rx="10" ry="13" fill="#FFCBA8" />
          <ellipse cx="158" cy="102" rx="10" ry="13" fill="#FFCBA8" />
          <ellipse cx="22" cy="102" rx="6" ry="8" fill="#FFB3C6" opacity="0.4" />
          <ellipse cx="158" cy="102" rx="6" ry="8" fill="#FFB3C6" opacity="0.4" />

          {/* ── BLUSH ── */}
          <motion.g initial={{ opacity: 0.5 }} animate={{ opacity: expr.blushOpacity }} transition={{ duration: 0.4 }}>
            <ellipse cx="42" cy="118" rx="14" ry="8" fill="#FFB3C6" style={{ filter: "blur(2.5px)" }} />
            <ellipse cx="138" cy="118" rx="14" ry="8" fill="#FFB3C6" style={{ filter: "blur(2.5px)" }} />
          </motion.g>

          {/* ── EYEBROWS ── */}
          <motion.g animate={{ translateY: expr.leftBrowY }} transition={{ duration: 0.35, ease: "easeOut" }}>
            <path d="M 54 75 Q 66 70 78 73" stroke="#2D1470" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </motion.g>
          <motion.g animate={{ translateY: expr.rightBrowY }} transition={{ duration: 0.35, ease: "easeOut" }}>
            <path d="M 102 73 Q 114 70 126 75" stroke="#2D1470" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </motion.g>

          {/* ── LEFT EYE (Lavender Byakugan-inspired) ── */}
          <g transform="translate(66, 98)">
            {/* White of eye */}
            <motion.ellipse
              cx="0"
              cy="0"
              rx="15"
              initial={{ ry: 16 }}
              animate={{ ry: 16 * eyeHeight }}
              transition={{ duration: isBlinking ? 0.08 : 0.35, ease: "easeOut" }}
              fill="white"
            />
            {/* Iris - lavender */}
            <motion.ellipse
              initial={{ cx: 0, cy: 0, ry: 11 }}
              cx="0"
              cy="0"
              rx="10"
              animate={{
                ry: 11 * Math.min(eyeHeight, 1),
                cx: expr.leftPupilX,
                cy: expr.leftPupilY,
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#C4B5FD"
            />
            {/* Pupil */}
            <motion.circle
              initial={{ cx: 0, cy: 0, r: 6 }}
              animate={{
                cx: expr.leftPupilX * 0.8,
                cy: expr.leftPupilY * 0.8,
                r: 6 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#7C3AED"
            />
            {/* Inner pupil */}
            <motion.circle
              initial={{ cx: 0, cy: 0, r: 3 }}
              animate={{
                cx: expr.leftPupilX * 0.8,
                cy: expr.leftPupilY * 0.8,
                r: 3 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#4C1D95"
            />
            {/* Shine */}
            <motion.circle
              initial={{ cx: -4, cy: -5, r: 3.5 }}
              animate={{
                cx: expr.leftPupilX * 0.5 - 4,
                cy: expr.leftPupilY * 0.5 - 5,
                r: 3.5 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="white"
            />
            <motion.circle
              initial={{ cx: 4, cy: -2, r: 2 }}
              animate={{
                cx: expr.leftPupilX * 0.5 + 4,
                cy: expr.leftPupilY * 0.5 - 2,
                r: 2 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="rgba(255,255,255,0.7)"
            />
            {/* Eyelashes */}
            <motion.path
              animate={{ scaleY: Math.min(eyeHeight, 1) }}
              d="M -15 -2 Q -13 -18 -6 -17 Q 0 -20 6 -17 Q 13 -18 15 -2"
              fill="#2D1470"
              style={{ transformOrigin: "0px 0px" }}
            />
          </g>

          {/* ── RIGHT EYE ── */}
          <g transform="translate(114, 98)">
            <motion.ellipse
              cx="0"
              cy="0"
              rx="15"
              initial={{ ry: 16 }}
              animate={{ ry: 16 * eyeHeight }}
              transition={{ duration: isBlinking ? 0.08 : 0.35, ease: "easeOut" }}
              fill="white"
            />
            <motion.ellipse
              initial={{ cx: 0, cy: 0, ry: 11 }}
              cx="0"
              cy="0"
              rx="10"
              animate={{
                ry: 11 * Math.min(eyeHeight, 1),
                cx: expr.rightPupilX,
                cy: expr.rightPupilY,
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#C4B5FD"
            />
            <motion.circle
              initial={{ cx: 0, cy: 0, r: 6 }}
              animate={{
                cx: expr.rightPupilX * 0.8,
                cy: expr.rightPupilY * 0.8,
                r: 6 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#7C3AED"
            />
            <motion.circle
              initial={{ cx: 0, cy: 0, r: 3 }}
              animate={{
                cx: expr.rightPupilX * 0.8,
                cy: expr.rightPupilY * 0.8,
                r: 3 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#4C1D95"
            />
            <motion.circle
              initial={{ cx: -4, cy: -5, r: 3.5 }}
              animate={{
                cx: expr.rightPupilX * 0.5 - 4,
                cy: expr.rightPupilY * 0.5 - 5,
                r: 3.5 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="white"
            />
            <motion.circle
              initial={{ cx: 4, cy: -2, r: 2 }}
              animate={{
                cx: expr.rightPupilX * 0.5 + 4,
                cy: expr.rightPupilY * 0.5 - 2,
                r: 2 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="rgba(255,255,255,0.7)"
            />
            <motion.path
              animate={{ scaleY: Math.min(eyeHeight, 1) }}
              d="M -15 -2 Q -13 -18 -6 -17 Q 0 -20 6 -17 Q 13 -18 15 -2"
              fill="#2D1470"
              style={{ transformOrigin: "0px 0px" }}
            />
          </g>

          {/* ── NOSE ── */}
          <ellipse cx="90" cy="122" rx="3.5" ry="2.5" fill="rgba(200,120,80,0.3)" />

          {/* ── MOUTH ── */}
          <motion.path
            d={MOUTHS.smile}
            animate={{ d: MOUTHS[expr.mouth] }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            stroke="#D08090"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />

          {/* Happy squint lines */}
          <AnimatePresence>
            {eyeHeight < 0.15 && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <path d="M 52 98 Q 66 90 80 98" stroke="#D08090" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M 100 98 Q 114 90 128 98" stroke="#D08090" strokeWidth="3" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── HANDS (cover eyes for hiding) ── */}
          <AnimatePresence>
            {expr.showHands && (
              <motion.g
                initial={{ y: 70, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 70, opacity: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 18 }}
              >
                {/* Left hand */}
                <g transform="translate(48, 98)">
                  <ellipse cx="0" cy="0" rx="24" ry="20" fill="#FFCBA8" />
                  <ellipse cx="-15" cy="-16" rx="8" ry="11" fill="#FFD5B7" transform="rotate(-20)" />
                  <ellipse cx="-5" cy="-20" rx="8" ry="12" fill="#FFD5B7" transform="rotate(-5)" />
                  <ellipse cx="8" cy="-19" rx="8" ry="12" fill="#FFD5B7" transform="rotate(8)" />
                  <ellipse cx="19" cy="-15" rx="8" ry="11" fill="#FFD5B7" transform="rotate(18)" />
                </g>
                {/* Right hand */}
                <g transform="translate(132, 98)">
                  <ellipse cx="0" cy="0" rx="24" ry="20" fill="#FFCBA8" />
                  <ellipse cx="15" cy="-16" rx="8" ry="11" fill="#FFD5B7" transform="rotate(20)" />
                  <ellipse cx="5" cy="-20" rx="8" ry="12" fill="#FFD5B7" transform="rotate(5)" />
                  <ellipse cx="-8" cy="-19" rx="8" ry="12" fill="#FFD5B7" transform="rotate(-8)" />
                  <ellipse cx="-19" cy="-15" rx="8" ry="11" fill="#FFD5B7" transform="rotate(-18)" />
                </g>
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── SWEAT DROP ── */}
          <AnimatePresence>
            {expr.showSweat && !isStatic && (
              <motion.g
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
              >
                <path d="M 145 60 Q 152 48 160 60 Q 164 68 154 72 Q 144 68 145 60 Z" fill="#93C5FD" opacity="0.85" />
                <circle cx="156" cy="62" r="3.5" fill="rgba(255,255,255,0.6)" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── WAVING ARM ── */}
          <AnimatePresence>
            {state === "waving" && !isStatic && (
              <motion.g
                initial={{ opacity: 0, rotate: -35 }}
                animate={{ opacity: 1, rotate: [-35, 15, -35, 15, -35] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.2, ease: "easeInOut", repeat: 1 }}
                style={{ transformOrigin: "130px 170px" }}
              >
                <path d="M 130 170 Q 155 148 168 120" stroke="#FFD5B7" strokeWidth="16" fill="none" strokeLinecap="round" />
                <circle cx="170" cy="115" r="16" fill="#FFCBA8" />
                <path d="M 158 106 Q 163 94 170 99" stroke="#FFD5B7" strokeWidth="6" fill="none" strokeLinecap="round" />
                <path d="M 165 102 Q 172 90 179 96" stroke="#FFD5B7" strokeWidth="6" fill="none" strokeLinecap="round" />
                <path d="M 172 105 Q 180 94 186 101" stroke="#FFD5B7" strokeWidth="6" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── HEARTS ── */}
          <AnimatePresence>
            {expr.showHearts && !isStatic && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {HEART_POSITIONS.map((h, i) => (
                  <motion.path
                    key={i}
                    d={`M ${h.x + 12 * h.scale} ${h.y + 10 * h.scale}
                        Q ${h.x + 12 * h.scale} ${h.y + 5 * h.scale} ${h.x + 8 * h.scale} ${h.y + 2 * h.scale}
                        Q ${h.x} ${h.y - 2 * h.scale} ${h.x} ${h.y + 5 * h.scale}
                        Q ${h.x} ${h.y - 2 * h.scale} ${h.x - 8 * h.scale} ${h.y + 2 * h.scale}
                        Q ${h.x - 12 * h.scale} ${h.y + 5 * h.scale} ${h.x - 12 * h.scale} ${h.y + 10 * h.scale}
                        Q ${h.x - 12 * h.scale} ${h.y + 16 * h.scale} ${h.x} ${h.y + 24 * h.scale}
                        Q ${h.x + 12 * h.scale} ${h.y + 16 * h.scale} ${h.x + 12 * h.scale} ${h.y + 10 * h.scale} Z`}
                    fill="#F9A8D4"
                    opacity="0.85"
                    initial={{ scale: 0, opacity: 0, y: 0 }}
                    animate={{
                      scale: [0, h.scale, h.scale * 0.9, h.scale],
                      opacity: [0, 0.9, 0.7, 0],
                      y: [0, -40, -60, -80],
                    }}
                    transition={{
                      duration: 2,
                      delay: h.delay,
                      repeat: Infinity,
                      repeatDelay: 1,
                    }}
                  />
                ))}
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── SPARKLES ── */}
          <AnimatePresence>
            {expr.showSparkles && !isStatic && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {SPARKLE_POSITIONS.map((s, i) => (
                  <motion.g
                    key={i}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{
                      scale: [0, 1.3, 1, 0.9, 1],
                      opacity: [0, 1, 0.9, 1, 0.7],
                      rotate: [0, 180, 360],
                    }}
                    transition={{
                      duration: 1.5,
                      delay: s.delay,
                      repeat: Infinity,
                      repeatDelay: 0.5,
                    }}
                    style={{ transformOrigin: `${s.x}px ${s.y}px` }}
                  >
                    <path
                      d={`M ${s.x} ${s.y - 9} L ${s.x + 2.5} ${s.y - 2.5} L ${s.x + 9} ${s.y} L ${s.x + 2.5} ${s.y + 2.5} L ${s.x} ${s.y + 9} L ${s.x - 2.5} ${s.y + 2.5} L ${s.x - 9} ${s.y} L ${s.x - 2.5} ${s.y - 2.5} Z`}
                      fill={i % 2 === 0 ? "#FCD34D" : "#F9A8D4"}
                      opacity="0.9"
                    />
                  </motion.g>
                ))}
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </motion.div>

      {/* PIN Progress Dots */}
      <AnimatePresence>
        {(state === "watching" || state === "excited" || state === "anticipating") && pinFilled > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="flex gap-2 mt-2"
          >
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                animate={{
                  scale: i < pinFilled ? [1, 1.5, 1] : 1,
                  backgroundColor: i < pinFilled ? "#8B5CF6" : "rgba(255,255,255,0.35)",
                }}
                transition={{ duration: 0.3 }}
                className="w-3 h-3 rounded-full"
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
