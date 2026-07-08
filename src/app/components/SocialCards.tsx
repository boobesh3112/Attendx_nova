/**
 * SocialCards — Swipeable social media cards carousel for the Creator section.
 *
 * Features:
 *   • Touch + mouse drag with spring physics (no external carousel lib)
 *   • Centre card scales up (1.05), side cards scale down (0.85) + fade
 *   • Velocity-based flick detection for fast swipes
 *   • Resistance at edges (rubber-band effect)
 *   • Brand-coloured glow pulse on hover
 *   • Staggered entrance animation
 *   • Animated dot indicators
 *   • Opens URL in new tab on click
 */

import { useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "motion/react";

// ─── Data ─────────────────────────────────────────────────────────────────────

interface SocialLink {
  platform: string;
  handle:   string;
  url:      string;
  color:    string;
  gradient: string;
  gifFile:  string;   // filename under /platforms/, e.g. "instagram.gif"
}

const socialLinks: SocialLink[] = [
  {
    platform: "Instagram",
    handle:   "@_boobesh._",
    url:      "https://www.instagram.com/_boobesh._?igsh=aGFucWRzMm9ocnQ4",
    color:    "#E1306C",
    gradient: "from-purple-500 via-pink-500 to-orange-400",
    gifFile:  "instagram.gif",
  },
  {
    platform: "GitHub",
    handle:   "boobesh3112",
    url:      "https://github.com/boobesh3112",
    color:    "#6e40c9",
    gradient: "from-gray-700 to-gray-900",
    gifFile:  "github.gif",
  },
  {
    platform: "Discord",
    handle:   "boobesh3112",
    url:      "https://discord.com/users/boobesh1231",
    color:    "#5865F2",
    gradient: "from-indigo-500 to-violet-700",
    gifFile:  "discord.gif",
  },
  {
    platform: "LinkedIn",
    handle:   "Boobesh J",
    url:      "https://www.linkedin.com/in/boobesh-j-a904b6380",
    color:    "#0077B5",
    gradient: "from-blue-600 to-blue-800",
    gifFile:  "linkedin.gif",
  },
  {
    platform: "Twitter / X",
    handle:   "@boobeshj_07",
    url:      "https://x.com/boobeshj_07",
    color:    "#1DA1F2",
    gradient: "from-sky-400 to-blue-600",
    gifFile:  "twitter.gif",
  },
  {
    platform: "Telegram",
    handle:   "t.me/gangster_gaming_yt",
    url:      "https://t.me/gangster_gaming_yt",
    color:    "#0088cc",
    gradient: "from-cyan-400 to-blue-500",
    gifFile:  "telegram.gif",
  },
  {
    platform: "Threads",
    handle:   "@_boobesh._",
    url:      "https://www.threads.com/@_boobesh._",
    color:    "#888",
    gradient: "from-gray-700 to-gray-950",
    gifFile:  "threads.gif",
  },
  {
    platform: "Facebook",
    handle:   "Boobesh J",
    url:      "https://www.facebook.com/share/1BRdJUjoKq/",
    color:    "#1877F2",
    gradient: "from-blue-500 to-blue-700",
    gifFile:  "facebook.gif",
  },
];

// ─── Constants ────────────────────────────────────────────────────────────────

const CARD_W      = 200;   // card width  px
const CARD_GAP    = 16;    // gap between cards px
const STEP        = CARD_W + CARD_GAP;
const EDGE_RESIST = 0.25;  // rubber-band resistance (0–1)

// ─── Individual card ──────────────────────────────────────────────────────────

function SocialCard({
  link,
  index,
  active,
  offset,
  onClick,
}: {
  link:   SocialLink;
  index:  number;
  active: boolean;
  offset: number;   // distance from active centre in card units
  onClick: () => void;
}) {
  const absOffset = Math.abs(offset);
  const scale   = active ? 1.05 : Math.max(0.8, 1.05 - absOffset * 0.1);
  const opacity = active ? 1    : Math.max(0.45, 1 - absOffset * 0.2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.07, duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
      style={{ willChange: "transform, opacity" }}
    >
      <motion.div
        animate={{ scale, opacity }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        whileHover={active ? { y: -4 } : {}}
        whileTap={{ scale: scale * 0.96 }}
        onClick={onClick}
        className="relative cursor-pointer select-none flex-shrink-0"
        style={{ width: CARD_W }}
      >
        {/* Glow behind card (active only) */}
        {active && (
          <motion.div
            className="absolute inset-0 rounded-3xl pointer-events-none"
            animate={{ opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            style={{
              background: `radial-gradient(circle, ${link.color}55 0%, transparent 70%)`,
              filter: "blur(16px)",
              transform: "scale(1.15)",
            }}
          />
        )}

        {/* Card body */}
        <div
          className={`relative rounded-3xl overflow-hidden bg-gradient-to-br ${link.gradient}`}
          style={{ height: 220, boxShadow: active ? `0 12px 40px ${link.color}55` : "none" }}
        >
          {/* Glassmorphism overlay */}
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(135deg,rgba(255,255,255,0.12) 0%,rgba(255,255,255,0.04) 100%)",
              backdropFilter: "blur(2px)",
            }}
          />

          {/* Sheen sweep */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            animate={{ x: ["-100%", "200%"] }}
            transition={{ duration: 3.5, delay: index * 0.4, repeat: Infinity, repeatDelay: 4 }}
            style={{
              background: "linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.18) 50%,transparent 60%)",
              width: "60%",
            }}
          />

          {/* Content */}
          <div className="relative z-10 h-full flex flex-col items-center justify-center gap-3 px-4 text-white">
            {/* GIF icon */}
            <motion.div
              animate={active ? { scale: [1, 1.08, 1] } : {}}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              className="w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(4px)" }}
            >
              <img
                src={`/platforms/${link.gifFile}`}
                alt={link.platform}
                className="w-10 h-10 object-contain"
                draggable={false}
              />
            </motion.div>

            {/* Platform name */}
            <div className="text-center">
              <p className="font-bold text-base leading-tight">{link.platform}</p>
              <p
                className="text-xs mt-1 leading-snug break-all"
                style={{ color: "rgba(255,255,255,0.75)", maxWidth: 160 }}
              >
                {link.handle}
              </p>
            </div>

            {/* Visit chip */}
            <div
              className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{ background: "rgba(255,255,255,0.2)", backdropFilter: "blur(8px)" }}
            >
              Visit →
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Dot indicators ───────────────────────────────────────────────────────────

function Dots({ count, active }: { count: number; active: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mt-5">
      {Array.from({ length: count }, (_, i) => (
        <motion.div
          key={i}
          animate={{
            width:   i === active ? 24 : 6,
            opacity: i === active ? 1  : 0.35,
            backgroundColor: i === active ? "#a78bfa" : "#ffffff",
          }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="h-1.5 rounded-full"
        />
      ))}
    </div>
  );
}

// ─── Main carousel ────────────────────────────────────────────────────────────

export function SocialCards() {
  const [active, setActive]         = useState(0);
  const [dragging, setDragging]     = useState(false);
  const containerRef                = useRef<HTMLDivElement>(null);
  const startXRef                   = useRef(0);
  const startActiveRef              = useRef(0);
  const startTsRef                  = useRef(0);
  const isDraggingRef               = useRef(false);
  const movedRef                    = useRef(false);

  const count = socialLinks.length;

  // ─ clamp with rubber-band at edges ─
  const clampedIndex = (raw: number) =>
    Math.max(0, Math.min(count - 1, raw));

  // ─── Pointer handlers (works for both touch + mouse) ─────────────────────

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    isDraggingRef.current = true;
    movedRef.current      = false;
    startXRef.current     = e.clientX;
    startActiveRef.current = active;
    startTsRef.current    = Date.now();
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [active]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 5) movedRef.current = true;

    // Derive fractional card offset
    const rawIndex = startActiveRef.current - dx / STEP;

    // Rubber-band at edges
    let clamped: number;
    if (rawIndex < 0) {
      clamped = rawIndex * EDGE_RESIST;
    } else if (rawIndex > count - 1) {
      clamped = (count - 1) + (rawIndex - (count - 1)) * EDGE_RESIST;
    } else {
      clamped = rawIndex;
    }

    setActive(Math.round(Math.max(0, Math.min(count - 1, clamped))));
  }, [count]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setDragging(false);

    const dx       = e.clientX - startXRef.current;
    const dt       = Date.now() - startTsRef.current;
    const velocity = dx / dt; // px/ms

    // Velocity flick — fast swipe jumps an extra card
    let targetIndex = startActiveRef.current;
    if (velocity < -0.4 && active >= startActiveRef.current) {
      targetIndex = Math.min(count - 1, startActiveRef.current + 1);
    } else if (velocity > 0.4 && active <= startActiveRef.current) {
      targetIndex = Math.max(0, startActiveRef.current - 1);
    } else {
      targetIndex = active;
    }

    setActive(clampedIndex(targetIndex));
  }, [active, count]);

  // ─── Keyboard navigation ──────────────────────────────────────────────────

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft")  setActive(a => Math.max(0, a - 1));
    if (e.key === "ArrowRight") setActive(a => Math.min(count - 1, a + 1));
  }, [count]);

  // ─── Open link (only when not dragging) ──────────────────────────────────

  const handleCardClick = useCallback((link: SocialLink, index: number) => {
    if (movedRef.current) return; // suppress click after drag
    if (index !== active) {
      setActive(index);
      return;
    }
    if (link.url) window.open(link.url, "_blank", "noopener,noreferrer");
  }, [active]);

  // ─── Render ───────────────────────────────────────────────────────────────

  // Translate so active card is centred
  const containerWidth  = CARD_W * 3 + CARD_GAP * 2; // visible window hint
  const translateX      = -active * STEP;

  return (
    <div className="w-full">
      <p className="text-white/40 text-xs uppercase tracking-widest text-center mb-4" style={{ letterSpacing: "0.3em" }}>
        Connect with the Creator
      </p>

      {/* Overflow clip + drag surface */}
      <div
        ref={containerRef}
        className="overflow-hidden w-full touch-pan-y"
        style={{ cursor: dragging ? "grabbing" : "grab" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        tabIndex={0}
        role="listbox"
        aria-label="Social media links"
      >
        {/* Track — all cards in one row */}
        <motion.div
          className="flex"
          style={{ gap: CARD_GAP }}
          animate={{ x: translateX + (containerWidth / 2 - CARD_W / 2) }}
          transition={dragging
            ? { type: "tween", duration: 0 }
            : { type: "spring", stiffness: 350, damping: 38, mass: 0.9 }
          }
        >
          {socialLinks.map((link, i) => (
            <SocialCard
              key={link.platform}
              link={link}
              index={i}
              active={i === active}
              offset={i - active}
              onClick={() => handleCardClick(link, i)}
            />
          ))}
        </motion.div>
      </div>

      {/* Dot indicators */}
      <Dots count={count} active={active} />

      {/* Swipe hint — fades out after 3 s */}
      <SwipeHint />
    </div>
  );
}

// ─── Swipe hint (fades away after first interaction) ─────────────────────────

function SwipeHint() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(t);
  }, []);
  return (
    <AnimatePresence>
      {visible && (
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.4 }}
          className="text-center text-white/25 text-xs mt-3"
        >
          ← swipe to explore →
        </motion.p>
      )}
    </AnimatePresence>
  );
}
