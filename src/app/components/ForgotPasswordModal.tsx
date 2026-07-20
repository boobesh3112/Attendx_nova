/**
 * ForgotPasswordModal — security-question based password recovery.
 *
 * Flow:
 *  1. Show saved security question
 *  2. User enters answer (max 5 attempts, 30s cooldown after)
 *  3. On success → allow setting new password
 *  4. On success → saves new password + shows success animation
 */

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Eye, EyeOff, ShieldCheck, AlertTriangle, Check } from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

const MAX_ATTEMPTS  = 5;
const COOLDOWN_SECS = 30;

// Simple hash for answer storage (not cryptographic, but adds basic obfuscation)
function simpleHash(s: string): string {
  const lower = s.toLowerCase().trim();
  let h = 0;
  for (let i = 0; i < lower.length; i++) {
    h = (Math.imul(31, h) + lower.charCodeAt(i)) | 0;
  }
  return h.toString(36);
}

interface ForgotPasswordModalProps {
  isOpen:    boolean;
  onClose:   () => void;
  onSuccess: () => void;
}

type Stage = "question" | "new-password" | "done";

export function ForgotPasswordModal({ isOpen, onClose, onSuccess }: ForgotPasswordModalProps) {
  const [stage,      setStage]      = useState<Stage>("question");
  const [answer,     setAnswer]     = useState("");
  const [newPwd,     setNewPwd]     = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showPwd,    setShowPwd]    = useState(false);
  const [attempts,   setAttempts]   = useState(0);
  const [cooldown,   setCooldown]   = useState(0);
  const [error,      setError]      = useState("");
  const cooldownRef = useRef<ReturnType<typeof setInterval>>();

  // Get the saved question from user data
  const user = (() => {
    try { return JSON.parse(localStorage.getItem("user") ?? "{}"); }
    catch { return {}; }
  })();

  const question   = user.securityQuestion as string | undefined;
  const savedHash  = user.securityAnswerHash as string | undefined;
  const remaining  = MAX_ATTEMPTS - attempts;

  const startCooldown = () => {
    setCooldown(COOLDOWN_SECS);
    cooldownRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleCheckAnswer = () => {
    if (!answer.trim()) { setError("Please enter your answer."); return; }
    if (simpleHash(answer) === savedHash) {
      setError("");
      setStage("new-password");
      sounds.playSuccess();
      haptics.success();
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      haptics.error();
      sounds.playError();
      if (newAttempts >= MAX_ATTEMPTS) {
        setError(`Too many attempts. Please wait ${COOLDOWN_SECS}s.`);
        startCooldown();
        setAttempts(0);
      } else {
        setError(`Incorrect answer. ${MAX_ATTEMPTS - newAttempts} attempt${MAX_ATTEMPTS - newAttempts !== 1 ? "s" : ""} remaining.`);
      }
    }
  };

  const handleResetPassword = () => {
    if (!newPwd || newPwd.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPwd !== confirmPwd) { setError("Passwords do not match."); return; }

    const updated = { ...user, password: newPwd };
    localStorage.setItem("user", JSON.stringify(updated));
    setStage("done");
    sounds.playSuccess();
    haptics.success();
    setTimeout(onSuccess, 1800);
  };

  const reset = () => {
    setStage("question");
    setAnswer(""); setNewPwd(""); setConfirmPwd("");
    setAttempts(0); setError(""); setCooldown(0);
    clearInterval(cooldownRef.current);
  };

  const handleClose = () => { reset(); onClose(); };

  return (
    <BottomSheet isOpen={isOpen} onClose={handleClose} title="Reset Password" size="md" zIndex={250}>
      {/* No security question set */}
      {!question && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 text-center py-4"
        >
          <div className="w-14 h-14 mx-auto rounded-full flex items-center justify-center"
            style={{ background: "rgba(167,139,250,0.15)", border: "1px solid rgba(167,139,250,0.3)" }}>
            <ShieldCheck size={24} className="text-purple-400" />
          </div>
          <div className="space-y-2">
            <p className="text-white font-semibold">No recovery method set up</p>
            <p className="text-white/50 text-sm leading-relaxed">
              You haven't set a security question yet. Go to{" "}
              <span className="text-purple-300 font-medium">Profile → Security → Security Question</span>
              {" "}to set one up for future recovery.
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className="w-full py-3 rounded-2xl font-semibold text-white"
            style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}
          >
            Got it
          </motion.button>
        </motion.div>
      )}

      {/* Has security question — full flow */}
      {question && (
      <AnimatePresence mode="wait">

        {/* Stage 1: Security question */}
        {stage === "question" && (
          <motion.div key="q" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
            <div className="flex items-center gap-3 glass rounded-2xl p-4">
              <ShieldCheck size={20} className="text-purple-400 flex-shrink-0" />
              <div>
                <p className="text-white/50 text-xs">Security Question</p>
                <p className="text-white font-medium text-sm mt-0.5">{question}</p>
              </div>
            </div>

            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Your Answer</label>
              <input
                value={answer}
                onChange={e => { setAnswer(e.target.value); setError(""); }}
                onKeyDown={e => e.key === "Enter" && !cooldown && handleCheckAnswer()}
                placeholder="Type your answer…"
                disabled={cooldown > 0}
                className="w-full px-4 py-3 rounded-xl glass text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50 disabled:opacity-50"
              />
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 text-red-400 text-xs">
                <AlertTriangle size={13} />
                {error}
                {cooldown > 0 && <span className="ml-auto font-mono">{cooldown}s</span>}
              </motion.div>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleCheckAnswer}
              disabled={cooldown > 0 || !answer.trim()}
              className="w-full py-3.5 rounded-2xl font-semibold text-white transition-all disabled:opacity-50"
              style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}
            >
              {cooldown > 0 ? `Wait ${cooldown}s…` : "Verify Answer"}
            </motion.button>
          </motion.div>
        )}

        {/* Stage 2: New password */}
        {stage === "new-password" && (
          <motion.div key="p" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <div className="flex items-center gap-2 text-emerald-400 text-sm">
              <Check size={16} />
              <span>Identity verified! Set a new password.</span>
            </div>

            {["New Password", "Confirm Password"].map((lbl, i) => {
              const val = i === 0 ? newPwd : confirmPwd;
              const setter = i === 0 ? setNewPwd : setConfirmPwd;
              return (
                <div key={lbl}>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-white/60 text-xs font-semibold uppercase tracking-widest">{lbl}</label>
                    {val.length > 0 && (
                      <span className={`text-xs font-mono tabular-nums ${val.length >= 16 ? "text-red-400" : "text-white/35"}`}>
                        {val.length} / 16
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPwd ? "text" : "password"}
                      value={val}
                      maxLength={16}
                      onChange={e => { setter(e.target.value.slice(0, 16)); setError(""); }}
                      placeholder={i === 0 ? "Min. 6 characters" : "Repeat password"}
                      className="w-full px-4 py-3 rounded-xl glass text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50 pr-12"
                    />
                    {i === 0 && (
                      <button type="button" onClick={() => setShowPwd(!showPwd)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    )}
                  </div>
                  {val.length >= 16 && (
                    <p className="text-white/40 text-xs mt-1">Maximum password length is 16 characters.</p>
                  )}
                </div>
              );
            })}

            {error && (
              <p className="text-red-400 text-xs flex items-center gap-1.5">
                <AlertTriangle size={12} />{error}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleResetPassword}
              disabled={!newPwd || !confirmPwd}
              className="w-full py-3.5 rounded-2xl font-semibold text-white disabled:opacity-50"
              style={{ background: "linear-gradient(135deg,#10b981,#06b6d4)" }}
            >
              Reset Password
            </motion.button>
          </motion.div>
        )}

        {/* Stage 3: Done */}
        {stage === "done" && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6 space-y-3">
            <motion.div
              className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#10b981,#06b6d4)" }}
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 0.6 }}
            >
              <Check size={28} className="text-white" />
            </motion.div>
            <p className="text-white font-bold text-lg">Password Reset!</p>
            <p className="text-white/55 text-sm">You can now log in with your new password.</p>
          </motion.div>
        )}

      </AnimatePresence>
      )}
    </BottomSheet>
  );
}

// ─── Security question setup (used in SignUp) ─────────────────────────────────

export const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your primary school?",
  "What is your oldest sibling's middle name?",
  "What was your childhood nickname?",
  "What street did you grow up on?",
];

export { simpleHash as hashSecurityAnswer };
