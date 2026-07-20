import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
import { motion } from "motion/react";


export function LoadingScreen({ message = "Loading…" }: { message?: string }) {
  const level = getAnimLevel();
  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }} className="text-center flex flex-col items-center gap-6">
        <div className="relative w-20 h-20">
          {level !== "off" && (
            <motion.div className="absolute inset-0 rounded-full" animate={{ scale: [1, 1.45, 1], opacity: [0.4, 0, 0.4] }} transition={{ duration: 2, repeat: Infinity }} style={{ border: "2px solid rgba(167,139,250,0.4)", filter: "blur(2px)" }} />
          )}
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }} className="w-20 h-20 rounded-full" style={{ border: "3px solid rgba(255,255,255,0.08)", borderTopColor: "#a78bfa", borderRightColor: level !== "off" ? "#f472b6" : "transparent" }} />
          <motion.div className="absolute inset-0 flex items-center justify-center" animate={level !== "off" ? { scale: [0.8, 1.1, 0.8] } : {}} transition={{ duration: 1.8, repeat: Infinity }}>
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", boxShadow: "0 0 10px rgba(167,139,250,0.6)" }} />
          </motion.div>
        </div>
        <motion.p animate={level !== "off" ? { opacity: [0.5, 1, 0.5] } : {}} transition={{ duration: 1.8, repeat: Infinity }} className="text-white/70 text-sm tracking-wide">{message}</motion.p>
      </motion.div>
    </div>
  );
}

export function MiniSpinner({ size = 20, color = "#a78bfa" }: { size?: number; color?: string }) {
  return (
    <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
      style={{ width: size, height: size, borderRadius: "50%", border: `2px solid ${color}33`, borderTopColor: color, flexShrink: 0 }} />
  );
}

export function SplashLoader() {
  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center overflow-hidden">
      {[...Array(20)].map((_, i) => (
        <motion.div key={i} className="absolute w-2 h-2 bg-white/30 rounded-full"
          initial={{ x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight }}
          animate={{ y: [null, Math.random() * window.innerHeight], x: [null, Math.random() * window.innerWidth] }}
          transition={{ duration: Math.random() * 10 + 10, repeat: Infinity, repeatType: "reverse" }} />
      ))}
      <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 1, type: "spring", bounce: 0.5 }} className="text-center relative z-10">
        <motion.div animate={{ scale: [1, 1.2, 1], rotate: [0, 360] }} transition={{ duration: 2, repeat: Infinity }} className="w-24 h-24 mx-auto mb-6 bg-white/20 rounded-full flex items-center justify-center">
          <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="text-4xl font-bold text-white mb-2">ClassRep</motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="text-xl text-white/80">Attendance Manager</motion.p>
      </motion.div>
    </div>
  );
}
