import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Cake, PartyPopper } from "lucide-react";
import { storage } from "../utils/storage";
import { effectiveAnimLevel } from "../utils/animationMode";
import { sounds } from "../utils/sounds";

// Returns "MM-DD" for today
function todayMMDD(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${m}-${day}`;
}

function matchesDOB(dob: string): boolean {
  if (!dob) return false;
  const today = todayMMDD();
  // Support MM-DD, YYYY-MM-DD, MM/DD
  const normalized = dob.replace(/\//g, "-");
  if (normalized.length === 5) return normalized === today;          // MM-DD
  if (normalized.length === 10) return normalized.slice(5) === today; // YYYY-MM-DD
  return false;
}

interface Student {
  id: string;
  name: string;
  rollNo?: string;
  dob?: string;
  profilePhoto?: string;
}

function getTodayBirthdays(): Student[] {
  return storage.getStudents().filter((s: any) => matchesDOB(s.dob));
}

// Confetti particle
function ConfettiPiece({ delay, color }: { delay: number; color: string }) {
  const x = useMemo(() => Math.random() * 100, []);
  const rotate = useMemo(() => Math.random() * 720 - 360, []);
  const level = effectiveAnimLevel();
  if (level === "off") return null;

  return (
    <motion.div
      className="absolute rounded-sm pointer-events-none"
      style={{
        left: `${x}%`,
        top: "-10%",
        width: 6,
        height: 10,
        background: color,
        originX: "50%",
        originY: "50%",
      }}
      animate={{
        y: ["0%", "110%"],
        rotate: [0, rotate],
        opacity: [1, 0.8, 0],
      }}
      transition={{
        duration: 2 + Math.random() * 2,
        delay,
        ease: "easeIn",
        repeat: Infinity,
        repeatDelay: Math.random() * 3,
      }}
    />
  );
}

// Balloon
function Balloon({ color, x, delay }: { color: string; x: number; delay: number }) {
  const level = effectiveAnimLevel();
  if (level === "off") return null;

  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{ left: `${x}%`, bottom: "10%" }}
      animate={{ y: [0, -15, 0] }}
      transition={{ duration: 2.5 + Math.random(), delay, repeat: Infinity, ease: "easeInOut" }}
    >
      <motion.div
        className="w-8 h-10 rounded-full"
        style={{ background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.4), ${color})` }}
        animate={{ scaleX: [1, 0.95, 1] }}
        transition={{ duration: 1.5, delay: delay + 0.3, repeat: Infinity }}
      />
      <div className="w-0.5 h-8 bg-white/40 mx-auto" />
    </motion.div>
  );
}

const CONFETTI_COLORS = ["#f472b6", "#a78bfa", "#60a5fa", "#34d399", "#fbbf24", "#f87171", "#c084fc"];
const BALLOON_COLORS = ["#f472b6", "#a78bfa", "#60a5fa", "#fbbf24", "#f87171"];

export function BirthdayCelebrationWidget() {
  const [birthdays, setBirthdays] = useState<Student[]>(() => getTodayBirthdays());
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem("attendx_birthday_dismissed");
      if (!stored) return new Set();
      const parsed: string[] = JSON.parse(stored);
      // Only keep dismissals from today
      const todayKey = todayMMDD();
      return new Set(parsed.filter(id => id.startsWith(todayKey + ":")));
    } catch { return new Set(); }
  });
  const [activeIdx, setActiveIdx] = useState(0);
  const level = effectiveAnimLevel();

  // Refresh on storage changes
  useEffect(() => {
    const refresh = () => setBirthdays(getTodayBirthdays());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const visible = useMemo(
    () => birthdays.filter(s => !dismissed.has(`${todayMMDD()}:${s.id}`)),
    [birthdays, dismissed]
  );

  const dismiss = useCallback((student: Student) => {
    const key = `${todayMMDD()}:${student.id}`;
    setDismissed(prev => {
      const next = new Set(prev);
      next.add(key);
      const arr = Array.from(next);
      try { localStorage.setItem("attendx_birthday_dismissed", JSON.stringify(arr)); } catch {}
      return next;
    });
    sounds.playClick();
  }, []);

  const dismissAll = useCallback(() => {
    const keys = birthdays.map(s => `${todayMMDD()}:${s.id}`);
    setDismissed(new Set(keys));
    try { localStorage.setItem("attendx_birthday_dismissed", JSON.stringify(keys)); } catch {}
  }, [birthdays]);

  // Play a joyful sound on mount if there are birthdays
  useEffect(() => {
    if (visible.length > 0) {
      setTimeout(() => sounds.playSuccess?.(), 400);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (visible.length === 0) return null;

  const current = visible[activeIdx % visible.length];
  const confetti = useMemo(() => Array.from({ length: 20 }, (_, i) => ({
    id: i,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: i * 0.15,
  })), []);
  const balloons = useMemo(() => BALLOON_COLORS.map((c, i) => ({
    color: c,
    x: 5 + i * 20,
    delay: i * 0.3,
  })), []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      className="relative overflow-hidden rounded-2xl"
      style={{
        background: "linear-gradient(135deg, rgba(167,139,250,0.25) 0%, rgba(244,114,182,0.25) 50%, rgba(251,191,36,0.2) 100%)",
        border: "1.5px solid rgba(244,114,182,0.4)",
        boxShadow: level !== "off" ? "0 0 40px rgba(244,114,182,0.2), inset 0 0 30px rgba(167,139,250,0.1)" : undefined,
      }}
    >
      {/* Confetti layer */}
      {level !== "off" && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {confetti.map(c => <ConfettiPiece key={c.id} color={c.color} delay={c.delay} />)}
        </div>
      )}

      {/* Balloons */}
      {level === "high" && (
        <div className="absolute inset-0 pointer-events-none">
          {balloons.map((b, i) => <Balloon key={i} {...b} />)}
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <motion.div
              animate={level !== "off" ? { rotate: [0, -15, 15, -10, 10, 0] } : {}}
              transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 3 }}
            >
              <PartyPopper size={22} className="text-pink-400" />
            </motion.div>
            <div>
              <p className="text-white font-bold text-base">
                🎂 Birthday{visible.length > 1 ? "s" : ""} Today!
              </p>
              {visible.length > 1 && (
                <p className="text-white/50 text-xs">{visible.length} students celebrating</p>
              )}
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={dismissAll}
            className="glass p-1.5 rounded-lg text-white/50 hover:text-white/80"
          >
            <X size={16} />
          </motion.button>
        </div>

        {/* Birthday card(s) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-4 p-4 rounded-xl"
            style={{ background: "rgba(255,255,255,0.08)" }}
          >
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <motion.div
                animate={level !== "off" ? { scale: [1, 1.05, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {current.profilePhoto ? (
                  <img
                    src={current.profilePhoto}
                    alt={current.name}
                    className="w-16 h-16 rounded-full object-cover ring-2 ring-pink-400/60"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center ring-2 ring-pink-400/60">
                    <span className="text-white text-2xl font-bold">
                      {current.name?.charAt(0)?.toUpperCase() || "?"}
                    </span>
                  </div>
                )}
              </motion.div>
              {/* Cake badge */}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                <Cake size={12} className="text-white" />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1">
              <p className="text-white font-bold text-lg leading-tight">{current.name}</p>
              {current.rollNo && (
                <p className="text-white/50 text-xs">{current.rollNo}</p>
              )}
              <motion.p
                animate={level !== "off" ? { opacity: [0.7, 1, 0.7] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-pink-300 text-sm mt-1"
              >
                🎉 Happy Birthday! 🎊
              </motion.p>
            </div>

            {/* Dismiss single */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => dismiss(current)}
              className="glass px-3 py-1.5 rounded-lg text-white/60 text-xs hover:bg-white/10 transition-all"
            >
              Dismiss
            </motion.button>
          </motion.div>
        </AnimatePresence>

        {/* Multi-birthday pagination */}
        {visible.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-3">
            {visible.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => setActiveIdx(i)}
                className="rounded-full transition-all"
                style={{
                  width: i === activeIdx % visible.length ? 20 : 6,
                  height: 6,
                  background: i === activeIdx % visible.length ? "#f472b6" : "rgba(255,255,255,0.3)",
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sparkle corners */}
      {level !== "off" && (
        <>
          <motion.div
            className="absolute top-2 left-3 text-lg pointer-events-none"
            animate={{ scale: [1, 1.3, 1], rotate: [0, 20, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          >✨</motion.div>
          <motion.div
            className="absolute top-2 right-8 text-lg pointer-events-none"
            animate={{ scale: [1, 1.3, 1], rotate: [0, -20, 0] }}
            transition={{ duration: 2.3, repeat: Infinity, delay: 1 }}
          >⭐</motion.div>
          <motion.div
            className="absolute bottom-3 left-4 text-base pointer-events-none"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, delay: 0.2 }}
          >🎈</motion.div>
        </>
      )}
    </motion.div>
  );
}
