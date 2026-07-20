import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Shield, Lock, Fingerprint, Database, Wifi, Key, ChevronDown, ChevronUp } from "lucide-react";
import { backupHistory } from "../utils/backupHistory";
import { effectiveAnimLevel } from "../utils/animationMode";

interface SecurityFactor {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  score: number;
  maxScore: number;
  achieved: boolean;
  color: string;
}

interface ScoreTier {
  label: string;
  minScore: number;
  color: string;
  glow: string;
  gradient: [string, string];
  emoji: string;
}

const TIERS: ScoreTier[] = [
  { label: "Excellent", minScore: 80, color: "#4ade80", glow: "rgba(74,222,128,0.4)",  gradient: ["#4ade80", "#06b6d4"], emoji: "🟢" },
  { label: "Good",      minScore: 60, color: "#facc15", glow: "rgba(250,204,21,0.4)",  gradient: ["#facc15", "#f97316"], emoji: "🟡" },
  { label: "Fair",      minScore: 40, color: "#fb923c", glow: "rgba(251,146,60,0.4)",  gradient: ["#fb923c", "#f87171"], emoji: "🟠" },
  { label: "Poor",      minScore: 0,  color: "#f87171", glow: "rgba(248,113,113,0.4)", gradient: ["#f87171", "#dc2626"], emoji: "🔴" },
];

function getTier(score: number): ScoreTier {
  return TIERS.find(t => score >= t.minScore) ?? TIERS[TIERS.length - 1];
}

function calcFactors(): SecurityFactor[] {
  const user = (() => { try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; } })();
  const hasPassword  = !!(user.password && String(user.password).length >= 4);
  const hasPin       = !!(localStorage.getItem("userPin"));
  const hasBiometrics = !!(localStorage.getItem("webauthn_credential"));
  const isOnline     = navigator.onLine;

  const latest = backupHistory.getLatest();
  const hasRecentBackup = latest
    ? Date.now() - new Date(latest.createdAt).getTime() < 7 * 24 * 3600 * 1000
    : false;

  return [
    { id: "password",   label: "Password",      description: hasPassword ? "Strong password set"          : "No password configured",         icon: Lock,        score: hasPassword ? 25 : 0,      maxScore: 25, achieved: hasPassword,    color: "#a78bfa" },
    { id: "pin",        label: "PIN Lock",       description: hasPin ? "PIN authentication enabled"       : "Set a PIN for faster login",      icon: Key,         score: hasPin ? 20 : 0,           maxScore: 20, achieved: hasPin,         color: "#60a5fa" },
    { id: "biometrics", label: "Biometrics",     description: hasBiometrics ? "Fingerprint registered"    : "Register fingerprint in Security", icon: Fingerprint, score: hasBiometrics ? 15 : 0,    maxScore: 15, achieved: hasBiometrics,  color: "#f472b6" },
    { id: "backup",     label: "Recent Backup",  description: hasRecentBackup ? `Last: ${latest ? new Date(latest.createdAt).toLocaleDateString() : "—"}` : "No backup in 7 days", icon: Database, score: hasRecentBackup ? 25 : (latest ? 10 : 0), maxScore: 25, achieved: hasRecentBackup, color: "#34d399" },
    { id: "sync",       label: "Sync Status",    description: isOnline ? "Device online"                  : "Device offline",                  icon: Wifi,        score: isOnline ? 15 : 0,          maxScore: 15, achieved: isOnline,       color: "#38bdf8" },
  ];
}

const RING_R = 54;
const RING_CIRCUM = 2 * Math.PI * RING_R;

function Particle({ color, delay }: { color: string; delay: number }) {
  const x = useMemo(() => Math.random() * 100, []);
  if (effectiveAnimLevel() === "off") return null;
  return (
    <motion.div className="absolute rounded-full pointer-events-none"
      style={{ left: `${x}%`, bottom: "10%", width: 3, height: 3, background: color, opacity: 0.6 }}
      animate={{ y: [0, -60 - Math.random() * 40], x: [0, (Math.random() - 0.5) * 30], opacity: [0.6, 0], scale: [1, 0.3] }}
      transition={{ duration: 2.5 + Math.random() * 2, delay, repeat: Infinity, repeatDelay: 1 + Math.random() * 3, ease: "easeOut" }}
    />
  );
}

export function SecurityScoreWidget() {
  const [factors, setFactors] = useState<SecurityFactor[]>(() => calcFactors());
  const [expanded, setExpanded] = useState(false);
  const [animatedScore, setAnimatedScore] = useState(0);
  const level = effectiveAnimLevel();

  const totalScore = useMemo(() => factors.reduce((s, f) => s + f.score, 0), [factors]);
  const tier = getTier(totalScore);

  useEffect(() => {
    const refresh = () => setFactors(calcFactors());
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    window.addEventListener("backup-history-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      window.removeEventListener("backup-history-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    if (level === "off") { setAnimatedScore(totalScore); return; }
    let frame: number;
    const start = animatedScore;
    const end = totalScore;
    const startTime = performance.now();
    const animate = (now: number) => {
      const t = Math.min((now - startTime) / 1200, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedScore(Math.round(start + (end - start) * eased));
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [totalScore]); // eslint-disable-line react-hooks/exhaustive-deps

  const dashOffset = RING_CIRCUM * (1 - animatedScore / 100);
  const particles = useMemo(() => Array.from({ length: 8 }, (_, i) => ({ id: i, delay: i * 0.4 })), []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass-strong rounded-2xl p-5 relative overflow-hidden"
      style={{
        border: `1.5px solid ${tier.color}30`,
        boxShadow: level !== "off" ? `0 0 30px ${tier.glow}, inset 0 0 30px ${tier.glow}20` : undefined,
      }}
    >
      {level === "high" && particles.map(p => <Particle key={p.id} color={tier.color} delay={p.delay} />)}
      {level === "high" && (
        <motion.div className="absolute inset-0 rounded-2xl pointer-events-none"
          animate={{ opacity: [0.3, 0.5, 0.3] }} transition={{ duration: 3, repeat: Infinity }}
          style={{ background: `radial-gradient(ellipse at 50% 100%, ${tier.glow} 0%, transparent 70%)` }}
        />
      )}

      <div className="flex items-center justify-between mb-5 relative z-10">
        <div className="flex items-center gap-2">
          <motion.div animate={level !== "off" ? { scale: [1, 1.1, 1] } : {}} transition={{ duration: 2.5, repeat: Infinity }}>
            <Shield size={20} style={{ color: tier.color }} />
          </motion.div>
          <div>
            <p className="text-white font-semibold text-sm">Security Score</p>
            <p className="text-white/40 text-xs">{tier.emoji} {tier.label}</p>
          </div>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setExpanded(p => !p)} className="glass p-1.5 rounded-lg text-white/50 hover:text-white/80">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </motion.button>
      </div>

      <div className="flex items-center gap-6 relative z-10">
        <div className="relative flex-shrink-0">
          <svg width={128} height={128} className="-rotate-90">
            <defs>
              <linearGradient id={`sg-${tier.label}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={tier.gradient[0]} />
                <stop offset="100%" stopColor={tier.gradient[1]} />
              </linearGradient>
              <filter id="sg-glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <circle cx={64} cy={64} r={RING_R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={10} />
            <motion.circle cx={64} cy={64} r={RING_R} fill="none" stroke={`url(#sg-${tier.label})`} strokeWidth={10} strokeLinecap="round"
              strokeDasharray={RING_CIRCUM} initial={{ strokeDashoffset: RING_CIRCUM }}
              animate={{ strokeDashoffset: dashOffset }} transition={{ duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94] }}
              filter={level !== "off" ? "url(#sg-glow)" : undefined}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-white leading-none">{animatedScore}</span>
            <span className="text-white/40 text-xs mt-0.5">/ 100</span>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 gap-1.5">
          {factors.map(f => (
            <div key={f.id} className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
                style={{ background: f.achieved ? `${f.color}25` : "rgba(255,255,255,0.05)" }}>
                <f.icon size={11} style={{ color: f.achieved ? f.color : "rgba(255,255,255,0.3)" }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white/70 text-[11px]">{f.label}</span>
                  <span className="text-[10px] font-semibold" style={{ color: f.achieved ? f.color : "rgba(255,255,255,0.3)" }}>
                    {f.score}/{f.maxScore}
                  </span>
                </div>
                <div className="h-1 bg-white/10 rounded-full mt-0.5 overflow-hidden">
                  <motion.div className="h-full rounded-full" style={{ background: f.achieved ? f.color : "rgba(255,255,255,0.15)" }}
                    initial={{ width: 0 }} animate={{ width: `${(f.score / f.maxScore) * 100}%` }}
                    transition={{ duration: 0.9, delay: 0.2 }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }} className="overflow-hidden relative z-10">
            <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
              <p className="text-white/40 text-xs uppercase tracking-wider">Security Breakdown</p>
              {factors.map((f, i) => (
                <motion.div key={f.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                  className="flex items-start gap-3 p-3 rounded-xl" style={{ background: f.achieved ? `${f.color}10` : "rgba(255,255,255,0.04)" }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: f.achieved ? `${f.color}20` : "rgba(255,255,255,0.08)" }}>
                    <f.icon size={16} style={{ color: f.achieved ? f.color : "rgba(255,255,255,0.3)" }} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-white text-sm font-medium">{f.label}</p>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                        style={{ color: f.achieved ? f.color : "rgba(255,255,255,0.3)", background: f.achieved ? `${f.color}15` : "rgba(255,255,255,0.06)" }}>
                        {f.achieved ? "✓ Secured" : "⚠ Action needed"}
                      </span>
                    </div>
                    <p className="text-white/50 text-xs mt-0.5">{f.description}</p>
                  </div>
                </motion.div>
              ))}
              {totalScore < 80 && (
                <div className="p-3 rounded-xl text-xs text-white/60" style={{ background: `${tier.color}10`, border: `1px solid ${tier.color}20` }}>
                  💡 <span className="text-white/80">Tip:</span>{" "}
                  {totalScore < 40 ? "Set a password and PIN to significantly improve your score."
                    : totalScore < 60 ? "Enable biometrics and take a backup to reach Good tier."
                    : "Register biometrics or take a recent backup to reach Excellent."}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
