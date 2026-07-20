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

interface AnimeAssistantProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  pinFilled?: number;
}

// Same-structure paths for morphing: M x1 y1 Q cx cy x2 y2
const MOUTHS: Record<string, string> = {
  smile: "M 56 116 Q 80 128 104 116",
  bigSmile: "M 50 113 Q 80 134 110 113",
  grin: "M 46 111 Q 80 140 114 111",
  neutral: "M 62 117 Q 80 119 98 117",
  sly: "M 58 115 Q 80 126 102 115",
  sad: "M 58 121 Q 80 111 102 121",
  worried: "M 54 122 Q 80 113 106 122",
  surprised: "M 68 112 Q 80 126 92 112",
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
  showStars: boolean;
};

const EXPRESSIONS: Record<AssistantState, ExpressionConfig> = {
  idle: {
    eyeScaleY: 1, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "smile", leftBrowY: 0, rightBrowY: 0, blushOpacity: 0.35,
    showHands: false, showSweat: false, showStars: false,
  },
  curious: {
    eyeScaleY: 1.15, leftPupilX: -4, leftPupilY: -2, rightPupilX: -4, rightPupilY: -2,
    mouth: "sly", leftBrowY: -4, rightBrowY: -2, blushOpacity: 0.4,
    showHands: false, showSweat: false, showStars: false,
  },
  attentive: {
    eyeScaleY: 1.05, leftPupilX: 2, leftPupilY: 1, rightPupilX: 2, rightPupilY: 1,
    mouth: "smile", leftBrowY: -2, rightBrowY: -2, blushOpacity: 0.45,
    showHands: false, showSweat: false, showStars: false,
  },
  hiding: {
    eyeScaleY: 0.05, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "neutral", leftBrowY: 0, rightBrowY: 0, blushOpacity: 0.65,
    showHands: true, showSweat: false, showStars: false,
  },
  watching: {
    eyeScaleY: 1.25, leftPupilX: 0, leftPupilY: 3, rightPupilX: 0, rightPupilY: 3,
    mouth: "bigSmile", leftBrowY: -5, rightBrowY: -5, blushOpacity: 0.45,
    showHands: false, showSweat: false, showStars: false,
  },
  excited: {
    eyeScaleY: 1.3, leftPupilX: 0, leftPupilY: 4, rightPupilX: 0, rightPupilY: 4,
    mouth: "grin", leftBrowY: -7, rightBrowY: -7, blushOpacity: 0.6,
    showHands: false, showSweat: false, showStars: false,
  },
  anticipating: {
    eyeScaleY: 1.2, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "surprised", leftBrowY: -3, rightBrowY: -3, blushOpacity: 0.4,
    showHands: false, showSweat: false, showStars: false,
  },
  success: {
    eyeScaleY: 0.08, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "grin", leftBrowY: -6, rightBrowY: -6, blushOpacity: 0.85,
    showHands: false, showSweat: false, showStars: true,
  },
  celebrating: {
    eyeScaleY: 0.08, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "grin", leftBrowY: -7, rightBrowY: -7, blushOpacity: 0.9,
    showHands: false, showSweat: false, showStars: true,
  },
  confused: {
    eyeScaleY: 0.9, leftPupilX: 3, leftPupilY: 2, rightPupilX: 3, rightPupilY: 2,
    mouth: "sad", leftBrowY: -4, rightBrowY: 3, blushOpacity: 0.15,
    showHands: false, showSweat: true, showStars: false,
  },
  concerned: {
    eyeScaleY: 0.85, leftPupilX: 0, leftPupilY: 2, rightPupilX: 0, rightPupilY: 2,
    mouth: "worried", leftBrowY: 5, rightBrowY: 5, blushOpacity: 0.1,
    showHands: false, showSweat: true, showStars: false,
  },
  waving: {
    eyeScaleY: 0.08, leftPupilX: 0, leftPupilY: 0, rightPupilX: 0, rightPupilY: 0,
    mouth: "bigSmile", leftBrowY: -6, rightBrowY: -6, blushOpacity: 0.8,
    showHands: false, showSweat: false, showStars: true,
  },
};

const MESSAGES: Partial<Record<AssistantState, string[]>> = {
  curious: ["What's your name? 👀", "Curious about you!"],
  hiding: ["No peeking! 🙈", "Privacy first~"],
  success: ["Welcome back! 🎉", "Let's go! ✨", "Login successful!"],
  celebrating: ["Yay! 🎊", "You're in! 🌟"],
  confused: ["Hmm... try again!", "That doesn't look right 🤔"],
  concerned: ["Having trouble? 💙", "Don't give up! Try again~"],
  waving: ["See you inside! 👋", "Bye bye~ 🌸"],
};

// Sparkle particle positions
const SPARKLE_POSITIONS = [
  { x: 20, y: 20, delay: 0 },
  { x: 140, y: 15, delay: 0.1 },
  { x: 10, y: 80, delay: 0.2 },
  { x: 155, y: 70, delay: 0.15 },
  { x: 50, y: 10, delay: 0.05 },
  { x: 120, y: 25, delay: 0.25 },
  { x: 30, y: 140, delay: 0.3 },
  { x: 145, y: 140, delay: 0.08 },
];

export function AnimeAssistant({
  state,
  message,
  animLevel = "high",
  pinFilled = 0,
}: AnimeAssistantProps) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [headTilt, setHeadTilt] = useState(0);
  const [displayMessage, setDisplayMessage] = useState<string | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expr = EXPRESSIONS[state];
  const isStatic = animLevel === "off";
  const isBalanced = animLevel === "balanced";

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
        setHeadTilt((prev) => (prev === 0 ? (Math.random() > 0.5 ? 4 : -4) : 0));
        scheduleHeadMove();
      }, 3000 + Math.random() * 4000);
    };
    scheduleHeadMove();
    return () => {
      if (headTimerRef.current) clearTimeout(headTimerRef.current);
    };
  }, [isStatic, isBalanced]);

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
              {/* Triangle pointer */}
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
            ? { y: [0, -10, 0, -6, 0], rotate: headTilt }
            : {
                y: [0, -5, 0],
                rotate: headTilt,
              }
        }
        transition={
          bounceAnim
            ? { duration: 0.5, ease: "easeInOut", repeat: 2 }
            : { duration: 3, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }
        }
        className="relative"
      >
        <svg
          viewBox="0 0 160 185"
          width="160"
          height="185"
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: "visible" }}
        >
          {/* Glow beneath character */}
          <ellipse
            cx="80"
            cy="182"
            rx="45"
            ry="6"
            fill="rgba(139,92,246,0.2)"
            style={{ filter: "blur(4px)" }}
          />

          {/* ── BODY / COLLAR ── */}
          <g transform="translate(80, 168)">
            {/* Body */}
            <ellipse cx="0" cy="0" rx="38" ry="22" fill="#7C3AED" />
            {/* Collar highlight */}
            <path d="M -18 -8 Q 0 -18 18 -8" stroke="#A78BFA" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* Tie / bow */}
            <path d="M -7 -5 L 0 2 L 7 -5 Q 0 -2 -7 -5 Z" fill="#EC4899" opacity="0.9" />
            <circle cx="0" cy="2" r="3" fill="#F9A8D4" />
          </g>

          {/* ── NECK ── */}
          <rect x="70" y="138" width="20" height="18" rx="8" fill="#FFD5B7" />

          {/* ── HAIR (back layer) ── */}
          <g>
            {/* Back hair strands */}
            <path
              d="M 30 75 Q 18 55 22 32 Q 28 15 45 12"
              stroke="#4C1D95"
              strokeWidth="16"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M 130 75 Q 142 55 138 32 Q 132 15 115 12"
              stroke="#4C1D95"
              strokeWidth="16"
              fill="none"
              strokeLinecap="round"
            />
          </g>

          {/* ── FACE ── */}
          <circle cx="80" cy="88" r="58" fill="#FFD5B7" />
          {/* Face shading */}
          <ellipse cx="80" cy="100" rx="55" ry="42" fill="rgba(255,180,140,0.15)" />

          {/* ── HAIR (front layer) ── */}
          <g>
            {/* Top hair bulk */}
            <path
              d="M 28 72 Q 22 45 30 25 Q 42 5 65 2 Q 80 0 95 2 Q 118 5 130 25 Q 138 45 132 72"
              fill="#4C1D95"
            />
            {/* Side bangs */}
            <path d="M 28 72 Q 20 82 22 100 Q 24 112 30 118" stroke="#4C1D95" strokeWidth="14" fill="none" strokeLinecap="round" />
            <path d="M 132 72 Q 140 82 138 100 Q 136 112 130 118" stroke="#4C1D95" strokeWidth="14" fill="none" strokeLinecap="round" />
            {/* Front bangs - left sweep */}
            <path d="M 30 25 Q 35 55 42 65 Q 48 72 55 74" fill="#5B21B6" stroke="#4C1D95" strokeWidth="1" />
            {/* Front bangs - center */}
            <path d="M 65 2 Q 68 35 72 52 Q 75 62 80 65" fill="#5B21B6" stroke="#4C1D95" strokeWidth="1" />
            {/* Front bangs - right */}
            <path d="M 130 25 Q 125 55 118 65 Q 112 72 105 74" fill="#5B21B6" stroke="#4C1D95" strokeWidth="1" />
            {/* Hair highlight */}
            <path d="M 55 8 Q 70 4 85 6" stroke="rgba(167,139,250,0.4)" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>

          {/* ── EARS ── */}
          <ellipse cx="22" cy="90" rx="9" ry="11" fill="#FFCBA8" />
          <ellipse cx="138" cy="90" rx="9" ry="11" fill="#FFCBA8" />
          <ellipse cx="22" cy="90" rx="5" ry="7" fill="#FFB3C6" opacity="0.5" />
          <ellipse cx="138" cy="90" rx="5" ry="7" fill="#FFB3C6" opacity="0.5" />

          {/* ── BLUSH ── */}
          <motion.g animate={{ opacity: expr.blushOpacity }} transition={{ duration: 0.4 }}>
            <ellipse cx="38" cy="105" rx="12" ry="7" fill="#FFB3C6" style={{ filter: "blur(2px)" }} />
            <ellipse cx="122" cy="105" rx="12" ry="7" fill="#FFB3C6" style={{ filter: "blur(2px)" }} />
          </motion.g>

          {/* ── EYEBROWS ── */}
          <motion.g animate={{ translateY: expr.leftBrowY }} transition={{ duration: 0.35, ease: "easeOut" }}>
            <path d="M 52 68 Q 62 64 72 66" stroke="#4C1D95" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </motion.g>
          <motion.g animate={{ translateY: expr.rightBrowY }} transition={{ duration: 0.35, ease: "easeOut" }}>
            <path d="M 88 66 Q 98 64 108 68" stroke="#4C1D95" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </motion.g>

          {/* ── LEFT EYE ── */}
          <g transform="translate(62, 88)">
            {/* White of eye */}
            <motion.ellipse
              cx="0"
              cy="0"
              rx="13"
              animate={{ ry: 14 * eyeHeight }}
              transition={{ duration: isBlinking ? 0.08 : 0.35, ease: "easeOut" }}
              fill="white"
            />
            {/* Iris */}
            <motion.ellipse
              cx="0"
              cy="0"
              rx="9"
              animate={{
                ry: 10 * Math.min(eyeHeight, 1),
                cx: expr.leftPupilX,
                cy: expr.leftPupilY,
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#4C1D95"
            />
            {/* Pupil */}
            <motion.circle
              animate={{
                cx: expr.leftPupilX * 0.8,
                cy: expr.leftPupilY * 0.8,
                r: 5.5 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#1E0050"
            />
            {/* Shine */}
            <motion.circle
              animate={{
                cx: expr.leftPupilX * 0.5 - 3,
                cy: expr.leftPupilY * 0.5 - 4,
                r: 3 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="white"
            />
            <motion.circle
              animate={{
                cx: expr.leftPupilX * 0.5 + 3,
                cy: expr.leftPupilY * 0.5 - 2,
                r: 1.5 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="rgba(255,255,255,0.6)"
            />
            {/* Eyelashes */}
            <motion.path
              animate={{ scaleY: Math.min(eyeHeight, 1) }}
              d="M -13 -1 Q -11 -16 -5 -15 Q 0 -17 5 -15 Q 11 -16 13 -1"
              fill="#2D1470"
              style={{ transformOrigin: "0px 0px" }}
            />
          </g>

          {/* ── RIGHT EYE ── */}
          <g transform="translate(98, 88)">
            <motion.ellipse
              cx="0"
              cy="0"
              rx="13"
              animate={{ ry: 14 * eyeHeight }}
              transition={{ duration: isBlinking ? 0.08 : 0.35, ease: "easeOut" }}
              fill="white"
            />
            <motion.ellipse
              cx="0"
              cy="0"
              rx="9"
              animate={{
                ry: 10 * Math.min(eyeHeight, 1),
                cx: expr.rightPupilX,
                cy: expr.rightPupilY,
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#4C1D95"
            />
            <motion.circle
              animate={{
                cx: expr.rightPupilX * 0.8,
                cy: expr.rightPupilY * 0.8,
                r: 5.5 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              fill="#1E0050"
            />
            <motion.circle
              animate={{
                cx: expr.rightPupilX * 0.5 - 3,
                cy: expr.rightPupilY * 0.5 - 4,
                r: 3 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="white"
            />
            <motion.circle
              animate={{
                cx: expr.rightPupilX * 0.5 + 3,
                cy: expr.rightPupilY * 0.5 - 2,
                r: 1.5 * Math.min(eyeHeight, 1),
              }}
              transition={{ duration: 0.35 }}
              fill="rgba(255,255,255,0.6)"
            />
            <motion.path
              animate={{ scaleY: Math.min(eyeHeight, 1) }}
              d="M -13 -1 Q -11 -16 -5 -15 Q 0 -17 5 -15 Q 11 -16 13 -1"
              fill="#2D1470"
              style={{ transformOrigin: "0px 0px" }}
            />
          </g>

          {/* ── NOSE ── */}
          <ellipse cx="80" cy="108" rx="3" ry="2" fill="rgba(200,120,80,0.35)" />

          {/* ── MOUTH ── */}
          <motion.path
            d={MOUTHS.smile}
            animate={{ d: MOUTHS[expr.mouth] }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            stroke="#C05060"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />

          {/* Happy squint lines (closed-eye smile arcs) */}
          <AnimatePresence>
            {eyeHeight < 0.15 && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <path d="M 50 88 Q 62 82 74 88" stroke="#C05060" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M 86 88 Q 98 82 110 88" stroke="#C05060" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── HANDS (cover eyes for hiding) ── */}
          <AnimatePresence>
            {expr.showHands && (
              <motion.g
                initial={{ y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 60, opacity: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 18 }}
              >
                {/* Left hand */}
                <g transform="translate(45, 88)">
                  <ellipse cx="0" cy="0" rx="22" ry="18" fill="#FFCBA8" />
                  {/* Fingers */}
                  <ellipse cx="-14" cy="-14" rx="7" ry="10" fill="#FFD5B7" transform="rotate(-20)" />
                  <ellipse cx="-4" cy="-18" rx="7" ry="11" fill="#FFD5B7" transform="rotate(-5)" />
                  <ellipse cx="7" cy="-17" rx="7" ry="11" fill="#FFD5B7" transform="rotate(8)" />
                  <ellipse cx="17" cy="-13" rx="7" ry="10" fill="#FFD5B7" transform="rotate(18)" />
                  {/* Knuckle lines */}
                  <path d="M -13 -10 Q -11 -14 -8 -12" stroke="#FFC09F" strokeWidth="1.5" fill="none" />
                  <path d="M -3 -14 Q -1 -18 2 -16" stroke="#FFC09F" strokeWidth="1.5" fill="none" />
                  <path d="M 8 -13 Q 10 -17 13 -15" stroke="#FFC09F" strokeWidth="1.5" fill="none" />
                </g>
                {/* Right hand */}
                <g transform="translate(115, 88)">
                  <ellipse cx="0" cy="0" rx="22" ry="18" fill="#FFCBA8" />
                  <ellipse cx="14" cy="-14" rx="7" ry="10" fill="#FFD5B7" transform="rotate(20)" />
                  <ellipse cx="4" cy="-18" rx="7" ry="11" fill="#FFD5B7" transform="rotate(5)" />
                  <ellipse cx="-7" cy="-17" rx="7" ry="11" fill="#FFD5B7" transform="rotate(-8)" />
                  <ellipse cx="-17" cy="-13" rx="7" ry="10" fill="#FFD5B7" transform="rotate(-18)" />
                  <path d="M 13 -10 Q 11 -14 8 -12" stroke="#FFC09F" strokeWidth="1.5" fill="none" />
                  <path d="M 3 -14 Q 1 -18 -2 -16" stroke="#FFC09F" strokeWidth="1.5" fill="none" />
                  <path d="M -8 -13 Q -10 -17 -13 -15" stroke="#FFC09F" strokeWidth="1.5" fill="none" />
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
                <path d="M 128 55 Q 134 45 140 55 Q 143 62 135 65 Q 127 62 128 55 Z" fill="#93C5FD" opacity="0.85" />
                <circle cx="136" cy="57" r="3" fill="rgba(255,255,255,0.5)" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── WAVING ARM ── */}
          <AnimatePresence>
            {state === "waving" && !isStatic && (
              <motion.g
                initial={{ opacity: 0, rotate: -30 }}
                animate={{ opacity: 1, rotate: [-30, 10, -30, 10, -30] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.2, ease: "easeInOut", repeat: 1 }}
                style={{ transformOrigin: "115px 148px" }}
              >
                <path d="M 115 148 Q 138 130 148 108" stroke="#FFD5B7" strokeWidth="14" fill="none" strokeLinecap="round" />
                <circle cx="150" cy="104" r="14" fill="#FFCBA8" />
                {/* Waving fingers */}
                <path d="M 140 96 Q 144 86 150 90" stroke="#FFD5B7" strokeWidth="5" fill="none" strokeLinecap="round" />
                <path d="M 146 93 Q 152 83 157 88" stroke="#FFD5B7" strokeWidth="5" fill="none" strokeLinecap="round" />
                <path d="M 152 95 Q 159 86 163 92" stroke="#FFD5B7" strokeWidth="5" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* ── SPARKLES ── */}
          <AnimatePresence>
            {expr.showStars && !isStatic && (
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
                      scale: [0, 1.2, 1, 0.8, 1],
                      opacity: [0, 1, 0.8, 1, 0.6],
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
                    {/* 4-point star */}
                    <path
                      d={`M ${s.x} ${s.y - 8} L ${s.x + 2} ${s.y - 2} L ${s.x + 8} ${s.y} L ${s.x + 2} ${s.y + 2} L ${s.x} ${s.y + 8} L ${s.x - 2} ${s.y + 2} L ${s.x - 8} ${s.y} L ${s.x - 2} ${s.y - 2} Z`}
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

      {/* PIN Progress Dots (shown during PIN entry) */}
      <AnimatePresence>
        {(state === "watching" || state === "excited" || state === "anticipating") && pinFilled > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="flex gap-2 mt-1"
          >
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                animate={{
                  scale: i < pinFilled ? [1, 1.4, 1] : 1,
                  backgroundColor: i < pinFilled ? "#8B5CF6" : "rgba(255,255,255,0.3)",
                }}
                transition={{ duration: 0.3 }}
                className="w-2.5 h-2.5 rounded-full"
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
