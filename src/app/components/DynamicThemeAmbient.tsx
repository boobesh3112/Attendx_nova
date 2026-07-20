import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { isDynamicModeEnabled, getCurrentPeriod, getDynamicConfig, type TimePeriod } from "../utils/dynamicTheme";
import { effectiveAnimLevel } from "../utils/animationMode";

// Stars for night mode
function NightStars({ count = 40 }: { count?: number }) {
  const stars = useMemo(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 60,
      size: 1 + Math.random() * 2.5,
      delay: Math.random() * 4,
      duration: 2 + Math.random() * 3,
    })), [count]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {stars.map(s => (
        <motion.div
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size }}
          animate={{ opacity: [0.2, 0.9, 0.2], scale: [1, 1.3, 1] }}
          transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      {/* Moon glow */}
      <motion.div
        className="absolute top-8 right-12 rounded-full"
        style={{
          width: 28,
          height: 28,
          background: "radial-gradient(circle, rgba(199,210,254,0.9) 0%, rgba(165,180,252,0.6) 40%, transparent 70%)",
          boxShadow: "0 0 40px 12px rgba(165,180,252,0.25)",
        }}
        animate={{ opacity: [0.7, 1, 0.7], scale: [1, 1.05, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

// Morning sun rays
function MorningSunRays() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <motion.div
        className="absolute -top-20 left-1/2 -translate-x-1/2"
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
        style={{ width: 120, height: 120 }}
      >
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="absolute top-1/2 left-1/2 origin-left"
            style={{
              width: 60,
              height: 2,
              background: "linear-gradient(90deg, rgba(251,191,36,0.6), transparent)",
              transform: `translate(-50%, -50%) rotate(${i * 45}deg)`,
            }}
          />
        ))}
      </motion.div>
      <div
        className="absolute -top-16 inset-x-0 h-48 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 60% 60% at 50% 0%, rgba(251,191,36,0.18) 0%, transparent 100%)" }}
      />
    </div>
  );
}

// Afternoon clouds
function AfternoonClouds() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[
        { top: "15%", duration: 25, delay: 0, opacity: 0.12, width: 80 },
        { top: "35%", duration: 35, delay: 5, opacity: 0.08, width: 60 },
        { top: "8%",  duration: 45, delay: 12, opacity: 0.1, width: 100 },
      ].map((c, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            top: c.top,
            width: c.width,
            height: c.width * 0.5,
            background: `rgba(186,230,253,${c.opacity})`,
            filter: "blur(8px)",
          }}
          animate={{ x: ["-20%", "120%"] }}
          transition={{ duration: c.duration, delay: c.delay, repeat: Infinity, ease: "linear" }}
        />
      ))}
      <div
        className="absolute -top-16 inset-x-0 h-48 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 60% 60% at 50% 0%, rgba(56,189,248,0.12) 0%, transparent 100%)" }}
      />
    </div>
  );
}

// Evening sunset
function EveningSunset() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(180deg, rgba(249,115,22,0.08) 0%, rgba(168,85,247,0.06) 50%, transparent 100%)" }}
      />
      {Array.from({ length: 6 }, (_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${15 + i * 14}%`,
            bottom: "20%",
            width: 4,
            height: 4,
            background: i % 2 === 0 ? "rgba(249,115,22,0.5)" : "rgba(251,191,36,0.5)",
          }}
          animate={{ y: [0, -80 - i * 10], opacity: [0.5, 0], scale: [1, 0.3] }}
          transition={{
            duration: 3 + i * 0.4,
            delay: i * 0.6,
            repeat: Infinity,
            repeatDelay: 1.5,
            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
}

export function DynamicThemeAmbient() {
  const [enabled, setEnabled] = useState(() => isDynamicModeEnabled());
  const [period, setPeriod] = useState<TimePeriod>(() => getCurrentPeriod());
  const level = effectiveAnimLevel();

  useEffect(() => {
    const handler = (e: Event) => setEnabled((e as CustomEvent<boolean>).detail);
    window.addEventListener("dynamic-mode-changed", handler as EventListener);
    return () => window.removeEventListener("dynamic-mode-changed", handler as EventListener);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setPeriod(getCurrentPeriod()), 60_000);
    return () => clearInterval(id);
  }, [enabled]);

  if (!enabled || level === "off") return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={period}
        className="absolute inset-0 pointer-events-none z-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.5, ease: "easeInOut" }}
      >
        {period === "morning" && <MorningSunRays />}
        {period === "afternoon" && <AfternoonClouds />}
        {period === "evening" && <EveningSunset />}
        {period === "night" && <NightStars />}
      </motion.div>
    </AnimatePresence>
  );
}

/** Hook for components that need to react to dynamic theme state */
export function useDynamicTheme() {
  const [enabled, setEnabled] = useState(() => isDynamicModeEnabled());
  const [period, setPeriod] = useState<TimePeriod>(() => getCurrentPeriod());

  useEffect(() => {
    const handler = (e: Event) => setEnabled((e as CustomEvent<boolean>).detail);
    window.addEventListener("dynamic-mode-changed", handler as EventListener);
    return () => window.removeEventListener("dynamic-mode-changed", handler as EventListener);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setPeriod(getCurrentPeriod()), 60_000);
    return () => clearInterval(id);
  }, [enabled]);

  const config = getDynamicConfig(period);
  return { isDynamic: enabled, period, config };
}
