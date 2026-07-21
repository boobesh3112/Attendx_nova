/**
 * ClassRepSplash — Track 2
 *
 * The original ClassRep logo spinner (rotating circle, progress bar,
 * floating particles) preserved exactly, with two additions:
 * 1. A "Get Started →" button that fades in after the animation settles.
 *    The user must tap it to proceed — no auto-navigation.
 * 2. A Live2D character scene rendered behind the card.
 */

import { useState } from "react";
import { motion } from "motion/react";
import { Live2DScene } from "./Live2DScene";

interface ClassRepSplashProps {
  onGetStarted: () => void;
}

export function ClassRepSplash({ onGetStarted }: ClassRepSplashProps) {
  const [btnVisible, setBtnVisible] = useState(false);

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center overflow-hidden relative">
      <Live2DScene />
      {/* ── Floating particles (original) ── */}
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-white/30 rounded-full"
          initial={{
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
          }}
          animate={{
            y: [null, Math.random() * window.innerHeight],
            x: [null, Math.random() * window.innerWidth],
          }}
          transition={{
            duration: Math.random() * 10 + 10,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        />
      ))}

      {/* ── Card ── */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 1, type: "spring", bounce: 0.5 }}
        className="text-center relative z-10"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="glass-strong splash-card rounded-3xl p-10 sm:p-12 shadow-2xl relative overflow-hidden"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.2),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(139,92,246,0.14),_transparent_20%)]" />
          <div className="pointer-events-none absolute inset-0 bg-white/5" />
          <div className="relative">
            {/* Spinning icon */}
            <motion.div
              animate={{ scale: [1, 1.2, 1], rotate: [0, 360] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="w-24 h-24 mx-auto mb-6 bg-white/20 rounded-full flex items-center justify-center"
            >
              <svg
                className="w-12 h-12 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </motion.div>
          </div>

          {/* Title */}
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="text-4xl font-bold text-white mb-2"
          >
            ClassRep
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 1, duration: 0.6 }}
            className="text-xl text-white/80"
          >
            Attendance Manager
          </motion.p>

          {/* Progress bar */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 1.5, duration: 0.8 }}
            onAnimationComplete={() => setBtnVisible(true)}
            className="mt-8 h-1 bg-white/50 rounded-full origin-left"
          />

          {/* ── Get Started button ── */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={btnVisible ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }}
            className="mt-8"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              onClick={onGetStarted}
              className="relative overflow-hidden px-8 py-3 rounded-2xl font-semibold text-purple-700 bg-white shadow-lg shadow-white/20 transition-colors hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white/60"
              style={{ letterSpacing: "0.04em" }}
            >
              {/* Shine sweep on hover */}
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ x: "-100%", skewX: "-18deg" }}
                whileHover={{ x: "300%" }}
                transition={{ duration: 0.55, ease: "easeInOut" }}
                style={{
                  width: "50%",
                  background:
                    "linear-gradient(90deg, transparent, rgba(139,92,246,0.15), transparent)",
                }}
              />
              <span className="relative z-10 flex items-center gap-2">
                Get Started
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                >
                  →
                </motion.span>
              </span>
            </motion.button>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}
