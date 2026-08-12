import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence, useAnimationControls } from "motion/react";
import { Eye, EyeOff, Check, X, ChevronLeft, ChevronRight, User, Mail, Building2, BookOpen, GraduationCap, Lock, Hash, Palette, Sparkles, Edit3, PartyPopper, Bot, Zap, Phone, MousePointer } from "lucide-react";
import { toast } from "sonner";
import { validatePin, getPinStrengthColor, getPinStrengthBg, getPinStrengthWidth } from "../utils/pinStrength";
import { companionManager } from "../utils/aiCompanion";
import type { CompanionType } from "../utils/aiCompanion";
import { cursorSystem, CURSOR_OPTIONS, type CursorType } from "../utils/cursorSystem";
import { PatternLock } from "../components/PatternLock";
import { NumericKeypad } from "../components/NumericKeypad";
import confetti from "canvas-confetti";
import { themeSystem } from "../utils/themeSystem";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";
import { animationMode } from "../utils/animationMode";
import { IntroExperience } from "../components/IntroExperience";
import { SECURITY_QUESTIONS, hashSecurityAnswer } from "../components/ForgotPasswordModal";
import { PrivacyPolicy } from "../components/legal/PrivacyPolicy";
import { TermsAndConditions } from "../components/legal/TermsAndConditions";

// ─── Constants ────────────────────────────────────────────────────────────────

const CURRENT_APP_VERSION = "1.0.0";

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  // Step 2 — Academic Info (name/email/password already collected in Login.tsx)
  collegeName: string;
  department: string;
  branch: string;
  semester: string;
  year: string;
  section: string;
  className: string;
  tutorName: string;
  tutorPhone: string;
  // Step 3 — Security (PIN + Pattern + Security Question)
  pin: string;
  pinConfirm: string;
  pinSkipped: boolean;
  securityQuestion: string;
  securityAnswer: string;
  // Step 4 — Timetable
  timetableChoice: "default" | "skip" | "";
  // Step 5 — Preferences
  companion: CompanionType;
  animationQuality: "off" | "balanced" | "high";
  theme: "dark" | "light" | "amoled";
  cursorStyle: CursorType;
}

const INITIAL_DATA: FormData = {
  collegeName: "",
  department: "",
  branch: "",
  semester: "",
  year: "",
  section: "",
  className: "",
  tutorName: "",
  tutorPhone: "",
  pin: "",
  pinConfirm: "",
  pinSkipped: false,
  securityQuestion: "",
  securityAnswer: "",
  timetableChoice: "",
  companion: "male",
  animationQuality: "high",
  theme: "dark",
  cursorStyle: cursorSystem.get(),
};

// 7 steps total
const STEPS = [
  { id: 1, label: "Welcome",     short: "Start"  },
  { id: 2, label: "Academic",    short: "Info"   },
  { id: 3, label: "Security",    short: "Secure" },
  { id: 4, label: "Timetable",   short: "Time"   },
  { id: 5, label: "Preferences", short: "Prefs"  },
  { id: 6, label: "Review",      short: "Review" },
  { id: 7, label: "Done",        short: "Done"   },
];
const TOTAL_STEPS = 7;

const YEARS     = ["1st Year", "2nd Year", "3rd Year", "4th Year",];
const SEMESTERS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
const THEMES = [
  { id: "dark",   label: "Dark",   icon: "🌙" },
  { id: "light",  label: "Light",  icon: "☀️" },
  { id: "amoled", label: "AMOLED", icon: "⚫" },
] as const;

// ─── Password utilities ───────────────────────────────────────────────────────

function getPasswordStrength(password: string) {
  const reqs = {
    length:    password.length >= 8 && password.length <= 24,
    uppercase: /[A-Z]/.test(password),
    number:    /[0-9]/.test(password),
    special:   /[!@#$%^&*(),.?":{}|<>_\-]/.test(password),
  };
  const met = Object.values(reqs).filter(Boolean).length;
  if (met === 0) return { label: "", color: "bg-white/20", width: "0%", score: 0, reqs };
  if (met <= 2)  return { label: "Weak",   color: "bg-red-500",    width: "33%", score: 1, reqs };
  if (met === 3) return { label: "Medium", color: "bg-yellow-500", width: "66%", score: 2, reqs };
  return           { label: "Strong", color: "bg-emerald-500", width: "100%", score: 3, reqs };
}

// ─── Stepper Progress Bar ─────────────────────────────────────────────────────

function StepperProgress({ current, total }: { current: number; total: number }) {
  const circleSize = total > 6 ? 24 : 30;
  return (
    <div className="w-full px-1 mb-4">
      <div className="flex items-start justify-between w-full">
        {STEPS.map((step, i) => {
          const done   = current > step.id;
          const active = current === step.id;
          return (
            <div key={step.id} className="flex items-start min-w-0"
              style={{ flex: i < STEPS.length - 1 ? "1 1 auto" : "0 0 auto" }}>
              {/* Circle + label stacked */}
              <div className="flex flex-col items-center flex-shrink-0 gap-1">
                <motion.div
                  animate={{
                    scale: active ? 1.1 : 1,
                    boxShadow: active
                      ? "0 0 0 3px rgba(167,139,250,0.25), 0 0 12px rgba(167,139,250,0.4)"
                      : "none",
                  }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="rounded-full flex items-center justify-center transition-colors duration-300 flex-shrink-0"
                  style={{
                    width: circleSize, height: circleSize,
                    background: done
                      ? "linear-gradient(135deg, #a78bfa, #f472b6)"
                      : active
                      ? "linear-gradient(135deg, rgba(167,139,250,0.4), rgba(244,114,182,0.4))"
                      : "rgba(255,255,255,0.07)",
                    border: active ? "1.5px solid rgba(167,139,250,0.7)"
                      : done ? "none"
                      : "1.5px solid rgba(255,255,255,0.15)",
                  }}
                >
                  <AnimatePresence mode="wait">
                    {done ? (
                      <motion.div key="check" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                        <Check size={total > 6 ? 11 : 14} className="text-white" strokeWidth={2.5} />
                      </motion.div>
                    ) : (
                      <motion.span key="num" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        style={{
                          fontSize: total > 6 ? 9 : 12,
                          fontWeight: 600,
                          color: active ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.35)",
                        }}>
                        {step.id}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Label — always visible */}
                <span
                  className="text-center leading-none transition-colors duration-300 whitespace-nowrap"
                  style={{
                    fontSize: total > 6 ? 7 : 9,
                    color: active ? "rgba(167,139,250,0.95)" : done ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.22)",
                    fontWeight: active ? 700 : 400,
                  }}
                >
                  {step.short}
                </span>
              </div>

              {/* Connector — vertically centered at circle midpoint */}
              {i < STEPS.length - 1 && (
                <div
                  className="relative flex-1 h-0.5 mx-0.5 overflow-hidden rounded-full bg-white/10"
                  style={{ minWidth: 4, marginTop: circleSize / 2 }}
                >
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full"
                    animate={{ width: done ? "100%" : "0%" }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    style={{ background: "linear-gradient(90deg, #a78bfa, #f472b6)" }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Input Field ─────────────────────────────────────────────────────────────

function Field({ label, icon: Icon, children, delay = 0 }: {
  label: string; icon: React.ElementType; children: React.ReactNode; delay?: number;
}) {
  return (
    <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.4 }} className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-white/75 text-sm font-medium">
        <Icon size={14} className="opacity-70" />{label}
      </label>
      {children}
    </motion.div>
  );
}

function TextInput({ value, onChange, placeholder, type = "text", suffix, required }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  type?: string; suffix?: React.ReactNode; required?: boolean;
}) {
  return (
    <div className="relative">
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl text-white placeholder-white/35 focus:outline-none transition-all duration-200 pr-12"
        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)" }}
        onFocus={(e) => {
          (e.target as HTMLInputElement).style.border = "1px solid rgba(167,139,250,0.5)";
          (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px rgba(167,139,250,0.1), inset 0 1px 0 rgba(255,255,255,0.05)";
        }}
        onBlur={(e) => {
          (e.target as HTMLInputElement).style.border = "1px solid rgba(255,255,255,0.12)";
          (e.target as HTMLInputElement).style.boxShadow = "inset 0 1px 0 rgba(255,255,255,0.05)";
        }} />
      {suffix && <div className="absolute right-3 top-1/2 -translate-y-1/2">{suffix}</div>}
    </div>
  );
}

function SelectInput({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder?: string;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full px-4 py-3 rounded-xl text-white focus:outline-none transition-all duration-200 appearance-none"
      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)", color: value ? "white" : "rgba(255,255,255,0.35)" }}>
      {placeholder && <option value="" style={{ background: "#1a0a2e", color: "rgba(255,255,255,0.4)" }}>{placeholder}</option>}
      {options.map((o) => <option key={o} value={o} style={{ background: "#1a0a2e", color: "white" }}>{o}</option>)}
    </select>
  );
}

// ─── PIN Input ────────────────────────────────────────────────────────────────

function PinInput({ value, onChange, disabled, error }: { value: string; onChange: (v: string) => void; disabled?: boolean; error?: boolean; }) {
  const digits = value.split("").concat(Array(4 - value.length).fill(""));
  const handleKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (/^\d$/.test(e.key) && value.length < 4) onChange(value + e.key);
    else if (e.key === "Backspace") onChange(value.slice(0, -1));
  };
  return (
    <div className="flex gap-3 justify-center focus:outline-none" tabIndex={0} onKeyDown={handleKey}
      role="group" aria-label="PIN input">
      {digits.map((d, i) => {
        const filled = i < value.length;
        return (
          <motion.div key={i}
            animate={{
              scale: filled ? [1, 1.12, 1] : 1,
              boxShadow: filled
                ? error
                  ? "0 0 12px rgba(239,68,68,0.5)"
                  : "0 0 12px rgba(167,139,250,0.5)"
                : "none",
            }}
            transition={{ duration: 0.2 }}
            className="w-14 h-14 rounded-xl flex items-center justify-center transition-colors duration-200"
            style={{
              background: filled
                ? error ? "rgba(239,68,68,0.15)" : "rgba(167,139,250,0.2)"
                : "rgba(255,255,255,0.05)",
              border: filled
                ? error ? "1.5px solid rgba(239,68,68,0.6)" : "1.5px solid rgba(167,139,250,0.6)"
                : "1.5px solid rgba(255,255,255,0.12)",
              opacity: disabled ? 0.4 : 1,
            }}>
            {filled ? (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="w-3 h-3 rounded-full"
                style={{ background: error ? "#f87171" : "#c084fc" }} />
            ) : null}
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Companion Option ─────────────────────────────────────────────────────────

function CompanionOption({ id, label, emoji, selected, onSelect }: {
  id: CompanionType; label: string; emoji: string; selected: boolean; onSelect: () => void;
}) {
  return (
    <motion.button type="button" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} onClick={onSelect}
      className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-200 focus:outline-none"
      style={{ background: selected ? "rgba(167,139,250,0.18)" : "rgba(255,255,255,0.05)",
        border: selected ? "1.5px solid rgba(167,139,250,0.6)" : "1.5px solid rgba(255,255,255,0.1)",
        boxShadow: selected ? "0 0 20px rgba(167,139,250,0.25)" : "none" }}
      aria-pressed={selected}>
      <span className="text-3xl">{emoji}</span>
      <span className="text-sm font-medium" style={{ color: selected ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.6)" }}>{label}</span>
      {selected && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
          className="w-5 h-5 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #a78bfa, #f472b6)" }}>
          <Check size={12} className="text-white" strokeWidth={3} />
        </motion.div>
      )}
    </motion.button>
  );
}

// ─── Step 1: Welcome ──────────────────────────────────────────────────────────

function StepWelcome({
  name,
  acceptedTerms,
  acceptedPrivacy,
  onAcceptTerms,
  onAcceptPrivacy,
  showErrors,
}: {
  name?: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  onAcceptTerms: (v: boolean) => void;
  onAcceptPrivacy: (v: boolean) => void;
  showErrors: boolean;
}) {
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const bothAccepted = acceptedTerms && acceptedPrivacy;

  return (
    <motion.div className="text-center space-y-5 py-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <motion.div animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        className="text-6xl mx-auto w-20 h-20 flex items-center justify-center">🎓</motion.div>
      <div className="space-y-2">
        <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="text-white font-bold" style={{ fontSize: "clamp(1.4rem, 4vw, 1.8rem)" }}>
          Welcome{name ? `, ${name.split(" ")[0]}` : ""}!
        </motion.h2>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
          className="text-white/60 leading-relaxed max-w-xs mx-auto text-sm">
          Let's set up your ClassRep account in a few quick steps. Please review and accept our policies to start.
        </motion.p>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="flex flex-col gap-2 max-w-xs mx-auto text-left">
        {[
          { icon: "🏫", text: "Academic details" },
          { icon: "🔐", text: "Security setup" },
          { icon: "🎨", text: "Your preferences" },
        ].map((item, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.1 }}
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <span className="text-base">{item.icon}</span>
            <span className="text-white/70 text-xs font-medium">{item.text}</span>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Legal Terms & Privacy Agreement Section ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="rounded-2xl p-4 text-left space-y-3.5 max-w-sm mx-auto mt-2"
        style={{
          background: bothAccepted
            ? "rgba(167,139,250,0.08)"
            : showErrors
            ? "rgba(239,68,68,0.08)"
            : "rgba(255,255,255,0.04)",
          border: bothAccepted
            ? "1px solid rgba(167,139,250,0.3)"
            : showErrors
            ? "1px solid rgba(239,68,68,0.35)"
            : "1px solid rgba(255,255,255,0.08)",
          transition: "background 0.3s, border-color 0.3s",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">📋</span>
            <p className="text-white/85 text-xs font-semibold uppercase tracking-wider">Terms & Privacy Policy *</p>
          </div>
          {bothAccepted && (
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Accepted ✓
            </span>
          )}
        </div>

        <AnimatePresence>
          {showErrors && !bothAccepted && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="text-red-400 text-xs font-medium"
            >
              ⚠️ You must accept both agreements to proceed.
            </motion.p>
          )}
        </AnimatePresence>

        <LegalCheckbox
          checked={acceptedTerms}
          onChange={onAcceptTerms}
          label="I agree to the"
          linkLabel="Terms & Conditions"
          onLinkClick={() => setShowTermsModal(true)}
          error={showErrors && !acceptedTerms}
        />

        <LegalCheckbox
          checked={acceptedPrivacy}
          onChange={onAcceptPrivacy}
          label="I agree to the"
          linkLabel="Privacy Policy"
          onLinkClick={() => setShowPrivacyModal(true)}
          error={showErrors && !acceptedPrivacy}
        />
      </motion.div>

      <TermsAndConditions open={showTermsModal} onClose={() => setShowTermsModal(false)} />
      <PrivacyPolicy open={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
    </motion.div>
  );
}

// ─── Step 2: Academic Info ────────────────────────────────────────────────────

function StepDetails({ data, onChange }: { data: FormData; onChange: (k: keyof FormData, v: string) => void; }) {
  return (
    <div className="space-y-4">
      <Field label="College Name *" icon={Building2} delay={0.05}>
        <TextInput value={data.collegeName} onChange={(v) => onChange("collegeName", v)}
          placeholder="e.g. PSNA College of Engineering and Technology" required />
      </Field>
      <Field label="Department *" icon={BookOpen} delay={0.1}>
        <TextInput value={data.department} onChange={(v) => onChange("department", v)}
          placeholder="e.g. Computer Science" required />
      </Field>
      <Field label="Branch" icon={GraduationCap} delay={0.12}>
        <TextInput value={data.branch} onChange={(v) => onChange("branch", v)}
          placeholder="e.g. B.Tech / B.E" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Semester" icon={GraduationCap} delay={0.14}>
          <SelectInput value={data.semester} onChange={(v) => onChange("semester", v)}
            options={SEMESTERS} placeholder="Semester" />
        </Field>
        <Field label="Year" icon={GraduationCap} delay={0.16}>
          <SelectInput value={data.year} onChange={(v) => onChange("year", v)}
            options={YEARS} placeholder="Select year" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Section" icon={BookOpen} delay={0.18}>
          <TextInput value={data.section} onChange={(v) => onChange("section", v)} placeholder="e.g. A" />
        </Field>
        <Field label="Class Name" icon={BookOpen} delay={0.2}>
          <TextInput value={data.className} onChange={(v) => onChange("className", v)} placeholder="e.g. CS-AI-3A" />
        </Field>
      </div>
      <Field label="Class Tutor Name" icon={User} delay={0.22}>
        <TextInput value={data.tutorName} onChange={(v) => onChange("tutorName", v)} placeholder="Enter tutor name" />
      </Field>
      <Field label="Tutor Phone" icon={Phone} delay={0.24}>
        <TextInput value={data.tutorPhone} onChange={(v) => onChange("tutorPhone", v)}
          placeholder="Enter phone number" type="tel" />
      </Field>
    </div>
  );
}

// ─── Step 3: Security (PIN + Pattern + Security Question) ─────────────────────

function StepSecurity({ data, onChange }: { data: FormData; onChange: (k: keyof FormData, v: string | boolean) => void; }) {
  const pinFull     = data.pin.length === 4;
  const confirmFull = data.pinConfirm.length === 4;
  const pinsMatch   = pinFull && confirmFull && data.pin === data.pinConfirm;
  const pinsMismatch = pinFull && confirmFull && data.pin !== data.pinConfirm;
  const pinValidation = pinFull ? validatePin(data.pin) : null;

  // Keypad targets first empty slot: pin → pinConfirm in sequence
  const handleKeypadPress = (digit: string) => {
    if (!pinFull) {
      onChange("pin", data.pin + digit);
      // Reset confirm when PIN changes
      if (data.pinConfirm) onChange("pinConfirm", "");
    } else if (!confirmFull) {
      onChange("pinConfirm", data.pinConfirm + digit);
    }
  };
  const handleKeypadBack = () => {
    if (data.pinConfirm.length > 0) {
      onChange("pinConfirm", data.pinConfirm.slice(0, -1));
    } else if (data.pin.length > 0) {
      onChange("pin", data.pin.slice(0, -1));
    }
  };

  return (
    <div className="space-y-5">
      {/* Info banner */}
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs"
        style={{ background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.25)" }}>
        <Lock size={13} className="text-purple-400 flex-shrink-0" />
        <span className="text-white/70">Your password was already set. Now add an optional PIN for quick login.</span>
      </motion.div>

      {/* Pattern Lock */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="rounded-2xl p-4 space-y-3"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center gap-2">
          <span className="text-lg">🔐</span>
          <span className="text-white/80 text-sm font-medium">Pattern Lock</span>
          <span className="text-white/35 text-xs ml-auto">(optional)</span>
        </div>
        <p className="text-white/40 text-xs">Draw a pattern for quick swipe-to-unlock access.</p>
        <PatternLock mode="setup" minDots={4}
          onComplete={(pattern) => { localStorage.setItem("attendx_pattern", pattern); }}
          onError={() => {}} />
      </motion.div>

      {/* PIN section */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="rounded-2xl p-4 space-y-3"
        style={{
          background: pinsMatch
            ? "rgba(52,211,153,0.05)"
            : pinsMismatch
            ? "rgba(239,68,68,0.05)"
            : "rgba(255,255,255,0.03)",
          border: pinsMatch
            ? "1px solid rgba(52,211,153,0.3)"
            : pinsMismatch
            ? "1px solid rgba(239,68,68,0.3)"
            : "1px solid rgba(255,255,255,0.07)",
          transition: "background 0.3s, border-color 0.3s",
        }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash size={15} className="text-purple-400" />
            <span className="text-white/80 text-sm font-medium">4-Digit PIN</span>
          </div>
          <button type="button"
            onClick={() => {
              const skip = !data.pinSkipped;
              onChange("pinSkipped", skip);
              if (skip) { onChange("pin", ""); onChange("pinConfirm", ""); }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: data.pinSkipped ? "rgba(167,139,250,0.15)" : "rgba(255,255,255,0.06)",
              border: data.pinSkipped ? "1px solid rgba(167,139,250,0.4)" : "1px solid rgba(255,255,255,0.1)",
              color: data.pinSkipped ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.5)" }}>
            {data.pinSkipped ? "Skipped" : "Skip PIN"}
          </button>
        </div>

        <AnimatePresence>
          {!data.pinSkipped && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">

              {/* ── Enter PIN ── */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-white/55 text-xs font-medium">Enter PIN</p>
                  {pinFull && (
                    <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ background: "rgba(167,139,250,0.15)", color: "rgba(167,139,250,0.9)" }}>
                      ✓ entered
                    </motion.span>
                  )}
                </div>
                <PinInput value={data.pin} onChange={(v) => { onChange("pin", v); onChange("pinConfirm", ""); }} disabled={pinFull} />
              </div>

              {/* ── Confirm PIN (shown after primary is complete) ── */}
              <AnimatePresence>
                {pinFull && (
                  <motion.div
                    key="confirm-row"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    className="space-y-2 overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-white/55 text-xs font-medium">Confirm PIN</p>
                      <AnimatePresence mode="wait">
                        {pinsMatch && (
                          <motion.span key="match" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: "rgba(52,211,153,0.15)", color: "rgba(52,211,153,0.9)" }}>
                            ✓ PINs match
                          </motion.span>
                        )}
                        {pinsMismatch && (
                          <motion.span key="mismatch" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: "rgba(239,68,68,0.15)", color: "rgba(239,68,68,0.9)" }}>
                            ✗ PINs don't match
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                    <PinInput
                      value={data.pinConfirm}
                      onChange={(v) => onChange("pinConfirm", v)}
                      disabled={false}
                      error={pinsMismatch}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Shared keypad */}
              <NumericKeypad
                onNumberPress={handleKeypadPress}
                onBackspace={handleKeypadBack}
                disabled={pinFull && confirmFull}
              />

              {/* Strength meter */}
              {pinFull && pinValidation && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="space-y-1.5">
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <motion.div className={`h-full rounded-full ${getPinStrengthBg(pinValidation.strength)}`}
                      animate={{ width: getPinStrengthWidth(pinValidation.strength) }} transition={{ duration: 0.4 }} />
                  </div>
                  <p className={`text-center text-xs ${getPinStrengthColor(pinValidation.strength)}`}>{pinValidation.message}</p>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Security Question */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="rounded-2xl p-4 space-y-3"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center gap-2">
          <span className="text-lg">🔑</span>
          <span className="text-white/80 text-sm font-medium">Security Question</span>
          <span className="text-white/35 text-xs ml-auto">(optional)</span>
        </div>
        <p className="text-white/40 text-xs">Used to recover your account if you forget your password.</p>
        <SelectInput
          value={data.securityQuestion}
          onChange={(v) => onChange("securityQuestion", v)}
          options={SECURITY_QUESTIONS}
          placeholder="Choose a question…"
        />
        {data.securityQuestion && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
            <TextInput
              value={data.securityAnswer}
              onChange={(v) => onChange("securityAnswer", v)}
              placeholder="Your answer (case-insensitive)"
            />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

// ─── Step 4: Timetable ────────────────────────────────────────────────────────

const DEFAULT_TIMETABLE_TEMPLATE = {
  periods: [
    { period: "1",     start: "08:40", end: "09:30" },
    { period: "2",     start: "09:30", end: "10:20" },
    { period: "Break", start: "10:20", end: "10:40" },
    { period: "3",     start: "10:40", end: "11:30" },
    { period: "4",     start: "11:30", end: "12:20" },
    { period: "Lunch", start: "12:20", end: "13:25" },
    { period: "5",     start: "13:25", end: "14:10" },
    { period: "6",     start: "14:10", end: "14:55" },
    { period: "Break", start: "14:55", end: "15:10" },
    { period: "7",     start: "15:10", end: "15:55" },
    { period: "8",     start: "15:55", end: "16:40" },
  ],
};

function StepTimetable({ data, onChange }: { data: FormData; onChange: (k: keyof FormData, v: string) => void; }) {
  const selected = data.timetableChoice;
  const choose = (choice: "default" | "skip") => {
    onChange("timetableChoice", choice);
    if (choice === "default") {
      localStorage.setItem("custom_timetable", JSON.stringify(DEFAULT_TIMETABLE_TEMPLATE));
    }
  };
  return (
    <motion.div className="space-y-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <p className="text-white/55 text-sm text-center leading-relaxed">
        Set up your default class schedule — you can customise it anytime in Profile → Timetable.
      </p>
      <div className="grid grid-cols-1 gap-3">
        {[
          { id: "default" as const, emoji: "📅", title: "Use Default Template", desc: "Standard 8-period college schedule\n(08:40 – 16:40 with breaks)" },
          { id: "skip"    as const, emoji: "⏭️", title: "Skip for Now",          desc: "Set up later in Profile → Timetable" },
        ].map((opt) => (
          <motion.button key={opt.id} type="button" whileTap={{ scale: 0.97 }} onClick={() => choose(opt.id)}
            className="relative text-left p-4 rounded-2xl transition-all focus:outline-none"
            style={{ background: selected === opt.id ? "rgba(167,139,250,0.15)" : "rgba(255,255,255,0.04)",
              border: selected === opt.id ? "1.5px solid rgba(167,139,250,0.6)" : "1.5px solid rgba(255,255,255,0.08)",
              boxShadow: selected === opt.id ? "0 0 20px rgba(167,139,250,0.25)" : "none" }}>
            {selected === opt.id && (
              <motion.div layoutId="timetable-glow" className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{ background: "rgba(167,139,250,0.06)" }} />
            )}
            <div className="flex items-start gap-3 relative z-10">
              <span className="text-2xl mt-0.5">{opt.emoji}</span>
              <div>
                <p className="text-white font-semibold text-sm">{opt.title}</p>
                <p className="text-white/45 text-xs mt-0.5 whitespace-pre-line">{opt.desc}</p>
              </div>
              {selected === opt.id && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="ml-auto w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>
                  <Check size={12} className="text-white" strokeWidth={3} />
                </motion.div>
              )}
            </div>
          </motion.button>
        ))}
      </div>
      {selected === "default" && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
          className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="px-4 py-2 bg-white/5">
            <p className="text-white/50 text-xs font-semibold uppercase tracking-widest">Preview</p>
          </div>
          {DEFAULT_TIMETABLE_TEMPLATE.periods.slice(0, 6).map((p, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`flex items-center gap-3 px-4 py-2 text-xs border-t border-white/5 ${
                p.period === "Break" || p.period === "Lunch" ? "text-amber-400/70 bg-amber-500/5" : "text-white/65"
              }`}>
              <span className="w-12 flex-shrink-0 font-mono">{p.start}</span>
              <span>{p.period === "Break" || p.period === "Lunch" ? `— ${p.period} —` : `Period ${p.period}`}</span>
            </motion.div>
          ))}
          <div className="px-4 py-1.5 text-white/30 text-xs text-center">
            +{DEFAULT_TIMETABLE_TEMPLATE.periods.length - 6} more entries…
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ─── Step 5: Preferences ──────────────────────────────────────────────────────

function StepPreferences({ data, onChange }: {
  data: FormData; onChange: (k: keyof FormData, v: string) => void;
}) {
  return (
    <div className="space-y-6">
      {/* AI Companion */}
      <div>
        <p className="text-white/60 text-sm font-medium mb-3 flex items-center gap-2">
          <Bot size={15} className="text-purple-400" /> AI Companion
        </p>
        <div className="grid grid-cols-3 gap-2">
          {([
            { id: "male"    as CompanionType, label: "Alex",   emoji: "🧑" },
            { id: "female"  as CompanionType, label: "Aria",   emoji: "👩" },
            { id: "robot"   as CompanionType, label: "Cypher", emoji: "🤖" },
            { id: "minimal" as CompanionType, label: "Dot",    emoji: "⚫" },
            { id: "none"    as CompanionType, label: "None",   emoji: "➖" },
          ]).map((c) => (
            <CompanionOption key={c.id} id={c.id} label={c.label} emoji={c.emoji}
              selected={data.companion === c.id} onSelect={() => onChange("companion", c.id)} />
          ))}
        </div>
      </div>

      {/* Theme */}
      <div>
        <p className="text-white/60 text-sm font-medium mb-3 flex items-center gap-2">
          <Palette size={15} className="text-purple-400" /> Theme
        </p>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <motion.button key={t.id} type="button" whileTap={{ scale: 0.95 }}
              onClick={() => onChange("theme", t.id)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
              style={{ background: data.theme === t.id ? "rgba(167,139,250,0.18)" : "rgba(255,255,255,0.05)",
                border: data.theme === t.id ? "1.5px solid rgba(167,139,250,0.6)" : "1.5px solid rgba(255,255,255,0.1)",
                boxShadow: data.theme === t.id ? "0 0 16px rgba(167,139,250,0.2)" : "none" }}>
              <span className="text-xl">{t.icon}</span>
              <span className="text-xs font-medium" style={{ color: data.theme === t.id ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.6)" }}>{t.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Animation Quality */}
      <div>
        <p className="text-white/60 text-sm font-medium mb-3 flex items-center gap-2">
          <Zap size={15} className="text-purple-400" /> Animation Quality
        </p>
        <div className="grid grid-cols-3 gap-2">
          {([ { id: "high", label: "High", desc: "All effects" }, { id: "balanced", label: "Balanced", desc: "Essential" }, { id: "off", label: "Off", desc: "None" } ] as const).map((a) => (
            <motion.button key={a.id} type="button" whileTap={{ scale: 0.95 }}
              onClick={() => onChange("animationQuality", a.id)}
              className="flex flex-col items-center gap-1 p-3 rounded-xl text-center transition-all"
              style={{ background: data.animationQuality === a.id ? "rgba(167,139,250,0.18)" : "rgba(255,255,255,0.05)",
                border: data.animationQuality === a.id ? "1.5px solid rgba(167,139,250,0.6)" : "1.5px solid rgba(255,255,255,0.1)" }}>
              <span className="text-xs font-semibold" style={{ color: data.animationQuality === a.id ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.7)" }}>{a.label}</span>
              <span className="text-[10px] text-white/35">{a.desc}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Custom Cursor */}
      <div>
        <p className="text-white/60 text-sm font-medium mb-3 flex items-center gap-2">
          <MousePointer size={15} className="text-purple-400" /> Custom Cursor Style
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CURSOR_OPTIONS.map((c) => {
            const isSelected = data.cursorStyle === c.id;
            return (
              <motion.button
                key={c.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  onChange("cursorStyle", c.id);
                  cursorSystem.set(c.id);
                  haptics.light();
                  sounds.playClick();
                }}
                className={`p-2.5 rounded-xl text-left transition-all flex items-center gap-2.5 relative overflow-hidden ${
                  isSelected
                    ? "bg-purple-500/20 border-2 border-purple-400/80 shadow-md shadow-purple-500/10"
                    : "glass border border-white/10 hover:bg-white/10 text-white/70"
                }`}
              >
                <span className="text-xl shrink-0">{c.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className={`text-xs font-semibold truncate ${isSelected ? "text-white" : "text-white/90"}`}>{c.name}</p>
                    <span className="px-1 py-0.2 rounded text-[8px] font-medium bg-white/10 text-purple-300 shrink-0">{c.badge}</span>
                  </div>
                  <p className="text-[10px] text-white/45 truncate mt-0.5">{c.desc}</p>
                </div>
                {isSelected && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-4 h-4 rounded-full bg-purple-400 flex items-center justify-center shrink-0">
                    <Check size={10} className="text-black" strokeWidth={3} />
                  </motion.div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Legal Checkbox ───────────────────────────────────────────────────────────

function LegalCheckbox({
  checked, onChange, label, linkLabel, onLinkClick, error,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  linkLabel: string;
  onLinkClick: () => void;
  error?: boolean;
}) {
  return (
    <motion.div
      animate={{ x: error && !checked ? [0, -4, 4, -4, 0] : 0 }}
      transition={{ duration: 0.35 }}
      className="flex items-start gap-3"
    >
      <motion.button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={`${label} — ${linkLabel}`}
        whileTap={{ scale: 0.88 }}
        onClick={() => onChange(!checked)}
        className="flex-shrink-0 w-6 h-6 rounded-lg mt-0.5 flex items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
        style={{
          background: checked
            ? "linear-gradient(135deg, #a78bfa, #f472b6)"
            : error
            ? "rgba(239,68,68,0.12)"
            : "rgba(255,255,255,0.06)",
          border: checked
            ? "none"
            : error
            ? "1.5px solid rgba(239,68,68,0.5)"
            : "1.5px solid rgba(255,255,255,0.18)",
          boxShadow: checked ? "0 0 14px rgba(167,139,250,0.45)" : "none",
        }}
      >
        <AnimatePresence mode="wait">
          {checked && (
            <motion.div
              key="check"
              initial={{ scale: 0, rotate: -20, opacity: 0 }}
              animate={{ scale: 1, rotate: 0,   opacity: 1 }}
              exit={{   scale: 0, rotate: 20,   opacity: 0 }}
              transition={{ type: "spring", stiffness: 460, damping: 22 }}
            >
              <Check size={13} className="text-white" strokeWidth={3} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      <p className="text-sm text-white/65 leading-relaxed select-none">
        {label}{" "}
        <button
          type="button"
          onClick={onLinkClick}
          className="font-semibold underline underline-offset-2 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-purple-400 rounded"
          style={{ color: "rgba(167,139,250,0.9)" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "rgba(244,114,182,0.95)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(167,139,250,0.9)")}
        >
          {linkLabel}
        </button>
      </p>
    </motion.div>
  );
}

// ─── Step 6: Review ───────────────────────────────────────────────────────────

function StepConfirmation({
  data, onEdit, acceptedTerms, acceptedPrivacy, onAcceptTerms, onAcceptPrivacy, showErrors,
}: {
  data:            FormData;
  onEdit:          (step: number) => void;
  acceptedTerms:   boolean;
  acceptedPrivacy: boolean;
  onAcceptTerms:   (v: boolean) => void;
  onAcceptPrivacy: (v: boolean) => void;
  showErrors:      boolean;
}) {
  const [showTermsModal,   setShowTermsModal]   = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const existingUser = (() => { try { return JSON.parse(localStorage.getItem("user") ?? "{}"); } catch { return {}; } })();
  const sections = [
    {
      step: 2, title: "Academic Info",
      items: [
        { label: "College",    value: data.collegeName },
        { label: "Department", value: data.department },
        { label: "Branch",     value: data.branch },
        { label: "Semester",   value: data.semester },
        { label: "Year",       value: data.year },
        { label: "Section",    value: data.section },
        { label: "Class",      value: data.className },
        { label: "Tutor",      value: data.tutorName },
      ],
    },
    {
      step: 3, title: "Security",
      items: [
        { label: "Password",          value: "••••••••" },
        { label: "PIN",               value: data.pinSkipped ? "Not set" : "••••" },
        { label: "Security Question", value: data.securityQuestion || "Not set" },
      ],
    },
    {
      step: 4, title: "Timetable",
      items: [{ label: "Setup", value: data.timetableChoice === "default" ? "Default template" : "Skip for now" }],
    },
    {
      step: 5, title: "Preferences",
      items: [
        { label: "Companion",  value: { male: "Alex 🧑", female: "Aria 👩", robot: "Cypher 🤖", minimal: "Dot ⚫", none: "None" }[data.companion] },
        { label: "Animation",  value: { off: "Off", balanced: "Balanced", high: "High" }[data.animationQuality] },
        { label: "Theme",      value: { dark: "Dark 🌙", light: "Light ☀️", amoled: "AMOLED ⚫" }[data.theme] },
        { label: "Cursor",     value: CURSOR_OPTIONS.find(c => c.id === data.cursorStyle)?.name || "Default Trail" },
      ],
    },
  ];

  const bothAccepted = acceptedTerms && acceptedPrivacy;

  return (
    <div className="space-y-4">
      {/* Show basic account info from Login */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <p className="text-white/80 text-sm font-semibold mb-3">Account</p>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-white/40">Name</span>
            <span className="text-white/80">{existingUser.name || "—"}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-white/40">Email</span>
            <span className="text-white/80 truncate max-w-[55%] text-right">{existingUser.email || "—"}</span>
          </div>
        </div>
      </motion.div>
      {sections.map((section, si) => (
        <motion.div key={section.step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: (si + 1) * 0.08 }}
          className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-white/80 text-sm font-semibold">{section.title}</span>
            <button type="button" onClick={() => onEdit(section.step)}
              className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 transition-colors">
              <Edit3 size={12} />Edit
            </button>
          </div>
          <div className="space-y-2">
            {section.items.map((item) => (
              <div key={item.label} className="flex justify-between text-sm">
                <span className="text-white/40">{item.label}</span>
                <span className="text-white/80 max-w-[55%] text-right truncate">{item.value || "—"}</span>
              </div>
            ))}
          </div>
        </motion.div>
      ))}

      {/* ── Legal Acceptance ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-2xl p-4 space-y-4"
        style={{
          background: bothAccepted
            ? "rgba(167,139,250,0.07)"
            : showErrors
            ? "rgba(239,68,68,0.06)"
            : "rgba(255,255,255,0.04)",
          border: bothAccepted
            ? "1px solid rgba(167,139,250,0.3)"
            : showErrors
            ? "1px solid rgba(239,68,68,0.3)"
            : "1px solid rgba(255,255,255,0.08)",
          transition: "background 0.3s, border-color 0.3s",
        }}
      >
        {/* Header */}
        <div className="flex items-center gap-2">
          <span className="text-base">📋</span>
          <p className="text-white/85 text-sm font-semibold">Legal Agreements</p>
          {bothAccepted && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="ml-auto w-5 h-5 rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #a78bfa, #f472b6)" }}
            >
              <Check size={11} className="text-white" strokeWidth={3} />
            </motion.div>
          )}
        </div>
        <p className="text-white/40 text-xs -mt-1">
          Please review and accept both documents to continue.
        </p>

        {/* Validation message */}
        <AnimatePresence>
          {showErrors && !bothAccepted && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
              style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)" }}
            >
              <span>⚠️</span>
              <span className="text-red-300">You must accept both agreements to create your account.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Terms row */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-white/55 text-xs font-medium uppercase tracking-widest">Terms & Conditions</p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowTermsModal(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: "rgba(167,139,250,0.12)",
                border: "1px solid rgba(167,139,250,0.3)",
                color: "rgba(167,139,250,0.9)",
              }}
              aria-label="Read Terms & Conditions"
            >
              Read
            </motion.button>
          </div>
          <LegalCheckbox
            checked={acceptedTerms}
            onChange={onAcceptTerms}
            label="I agree to the"
            linkLabel="Terms & Conditions"
            onLinkClick={() => setShowTermsModal(true)}
            error={showErrors && !acceptedTerms}
          />
        </div>

        <div className="h-px bg-white/6" />

        {/* Privacy row */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-white/55 text-xs font-medium uppercase tracking-widest">Privacy Policy</p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowPrivacyModal(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: "rgba(167,139,250,0.12)",
                border: "1px solid rgba(167,139,250,0.3)",
                color: "rgba(167,139,250,0.9)",
              }}
              aria-label="Read Privacy Policy"
            >
              Read
            </motion.button>
          </div>
          <LegalCheckbox
            checked={acceptedPrivacy}
            onChange={onAcceptPrivacy}
            label="I agree to the"
            linkLabel="Privacy Policy"
            onLinkClick={() => setShowPrivacyModal(true)}
            error={showErrors && !acceptedPrivacy}
          />
        </div>
      </motion.div>

      {/* Legal modals */}
      <TermsAndConditions open={showTermsModal}   onClose={() => setShowTermsModal(false)}   />
      <PrivacyPolicy      open={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
    </div>
  );
}

// ─── Step 7: Done ─────────────────────────────────────────────────────────────

function StepCompletion({ name }: { name: string }) {
  const controls = useAnimationControls();
  useEffect(() => {
    const fire = () => confetti({ particleCount: 120, spread: 80, origin: { x: 0.5, y: 0.6 }, colors: ["#a78bfa", "#f472b6", "#38bdf8", "#34d399"], zIndex: 9999 });
    const t1 = setTimeout(fire, 200);
    const t2 = setTimeout(fire, 800);
    const t3 = setTimeout(() => {
      confetti({ particleCount: 60, angle: 60,  spread: 60, origin: { x: 0 }, colors: ["#a78bfa", "#f472b6"] });
      confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1 }, colors: ["#38bdf8", "#34d399"] });
    }, 1200);
    controls.start({ rotate: [0, 10, -10, 10, 0], scale: [1, 1.15, 1] });
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [controls]);

  return (
    <motion.div className="text-center space-y-5 py-4" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}>
      <motion.div animate={controls} transition={{ duration: 0.8, ease: "easeInOut" }}
        className="w-24 h-24 mx-auto rounded-full flex items-center justify-center relative"
        style={{ background: "linear-gradient(135deg, rgba(167,139,250,0.25), rgba(244,114,182,0.25))",
          border: "2px solid rgba(167,139,250,0.5)", boxShadow: "0 0 40px rgba(167,139,250,0.3)" }}>
        <motion.div initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <motion.path d="M10 24L20 34L38 14" stroke="url(#checkGrad)" strokeWidth="4"
              strokeLinecap="round" strokeLinejoin="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.4, duration: 0.7, ease: "easeOut" }} />
            <defs>
              <linearGradient id="checkGrad" x1="10" y1="24" x2="38" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#a78bfa" /><stop offset="1" stopColor="#f472b6" />
              </linearGradient>
            </defs>
          </svg>
        </motion.div>
        <motion.div className="absolute inset-0 rounded-full pointer-events-none"
          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2, repeat: Infinity }}
          style={{ border: "2px solid rgba(167,139,250,0.4)" }} />
      </motion.div>
      <div className="space-y-2">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="flex items-center justify-center gap-2">
          <PartyPopper className="text-yellow-400" size={20} />
          <h2 className="text-white font-bold" style={{ fontSize: "1.6rem" }}>You're all set!</h2>
          <PartyPopper className="text-yellow-400" size={20} />
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
          className="text-white/60 leading-relaxed">
          Welcome aboard, <span className="text-purple-300 font-medium">{name.split(" ")[0]}</span>! Your ClassRep journey starts now.
        </motion.p>
      </div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
        className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
        {["📊 Analytics", "👥 Students", "📅 Timetable"].map((item) => (
          <div key={item} className="px-2 py-2 rounded-xl text-center text-xs text-white/60"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            {item}
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}

// ─── Nav Button ───────────────────────────────────────────────────────────────

function NavButton({ onClick, disabled, variant, children }: {
  onClick: () => void; disabled?: boolean; variant: "primary" | "ghost"; children: React.ReactNode;
}) {
  if (variant === "ghost") {
    return (
      <motion.button type="button" whileHover={{ scale: disabled ? 1 : 1.04 }} whileTap={{ scale: disabled ? 1 : 0.97 }}
        onClick={onClick} disabled={disabled}
        className="flex items-center gap-1.5 px-5 py-3 rounded-xl text-sm font-medium transition-colors"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
          color: disabled ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.65)", cursor: disabled ? "not-allowed" : "pointer" }}>
        {children}
      </motion.button>
    );
  }
  return (
    <motion.button type="button" whileHover={{ scale: disabled ? 1 : 1.04 }} whileTap={{ scale: disabled ? 1 : 0.97 }}
      onClick={onClick} disabled={disabled}
      className="flex items-center gap-1.5 px-6 py-3 rounded-xl text-sm font-semibold transition-all"
      style={{ background: disabled ? "rgba(167,139,250,0.15)" : "linear-gradient(135deg, #a78bfa, #f472b6)",
        color: disabled ? "rgba(255,255,255,0.3)" : "white", cursor: disabled ? "not-allowed" : "pointer",
        boxShadow: disabled ? "none" : "0 4px 20px rgba(167,139,250,0.35)" }}>
      {children}
    </motion.button>
  );
}

// ─── Main SignUp Component ────────────────────────────────────────────────────

export function SignUp() {
  const navigate = useNavigate();
  const [step, setStep]                   = useState(1);
  const [direction, setDirection]         = useState(1);
  const [data, setData]                   = useState<FormData>(INITIAL_DATA);
  const [completed, setCompleted]         = useState(false);
  const [showTrack3, setShowTrack3]       = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [showLegalErrors, setShowLegalErrors] = useState(false);

  // ✅ Guard: if setup already done redirect to app
  useEffect(() => {
    const done = localStorage.getItem("setupComplete");
    if (done === "true") navigate("/app", { replace: true });
  }, [navigate]);

  // ✅ Pre-fill name from localStorage user if available
  const userName = (() => { try { return JSON.parse(localStorage.getItem("user") ?? "{}").name || ""; } catch { return ""; } })();

  const updateField = useCallback((k: keyof FormData, v: string | boolean) => {
    setData((prev) => ({ ...prev, [k]: v }));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter"     && step < TOTAL_STEPS && !completed) handleNext();
      if (e.key === "ArrowLeft" && step > 1            && step < TOTAL_STEPS) handleBack();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const validateStep = (): boolean => {
    switch (step) {
      case 1: // Welcome + Terms Acceptance
        if (!acceptedTerms || !acceptedPrivacy) {
          setShowLegalErrors(true);
          toast.error("Please accept both legal agreements to continue");
          return false;
        }
        setShowLegalErrors(false);
        return true;
      case 2: // Academic Info
        if (!data.collegeName.trim()) { toast.error("Please enter your college name"); return false; }
        if (!data.department.trim())  { toast.error("Please enter your department");   return false; }
        // ✅ Save academic data immediately on Next
        localStorage.setItem("setupData", JSON.stringify({
          collegeName: data.collegeName,
          department:  data.department,
          branch:      data.branch,
          semester:    data.semester,
          year:        data.year,
          section:     data.section,
          className:   data.className,
          tutorName:   data.tutorName,
          tutorPhone:  data.tutorPhone,
        }));
        return true;
      case 3: // Security — PIN confirmation required
        if (!data.pinSkipped && data.pin.length > 0) {
          if (data.pin.length < 4) { toast.error("Enter all 4 PIN digits or skip PIN"); return false; }
          const pv = validatePin(data.pin);
          if (!pv.isValid) { toast.error(pv.message); return false; }
          if (data.pinConfirm.length < 4) { toast.error("Please confirm your PIN"); return false; }
          if (data.pin !== data.pinConfirm) { toast.error("PINs do not match — please re-enter"); return false; }
        }
        return true;
      case 4: // Timetable
        if (!data.timetableChoice) { toast.error("Please choose a timetable option"); return false; }
        return true;
      case 5: return true; // Preferences
      case 6: // Review + Legal
        if (!acceptedTerms || !acceptedPrivacy) {
          setShowLegalErrors(true);
          toast.error("Please accept both legal agreements to continue");
          return false;
        }
        setShowLegalErrors(false);
        return true;
      default: return true;
    }
  };

  const handleNext = () => {
    if (!validateStep()) return;
    haptics.light(); sounds.playClick();
    setDirection(1);
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  };

  const handleBack = () => {
    haptics.light(); sounds.playClick();
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleEdit = (targetStep: number) => {
    setDirection(-1);
    setStep(targetStep);
  };

  const handleComplete = () => {
    if (!validateStep()) return;
    // ✅ Merge preferences + legal acceptance into existing user
    const existingUser = (() => { try { return JSON.parse(localStorage.getItem("user") ?? "{}"); } catch { return {}; } })();
    const acceptedAt   = new Date().toISOString();
    localStorage.setItem("user", JSON.stringify({
      ...existingUser,
      companion:            data.companion,
      animationQuality:     data.animationQuality,
      theme:                data.theme,
      cursorStyle:          data.cursorStyle,
      // Legal acceptance (required)
      acceptedTerms:        true,
      acceptedPrivacyPolicy: true,
      acceptedAt,
      acceptedVersion:      CURRENT_APP_VERSION,
      // ✅ Security question from V2
      ...(data.securityQuestion && data.securityAnswer ? {
        securityQuestion:   data.securityQuestion,
        securityAnswerHash: hashSecurityAnswer(data.securityAnswer),
      } : {}),
    }));

    // Persist acceptance separately for quick lookup
    localStorage.setItem("legalAcceptedAt",      acceptedAt);
    localStorage.setItem("legalAcceptedVersion", CURRENT_APP_VERSION);

    // Save PIN (only if confirmed and matching)
    if (!data.pinSkipped && data.pin.length === 4 && data.pin === data.pinConfirm) {
      localStorage.setItem("userPin", data.pin);
    } else {
      localStorage.removeItem("userPin");
      localStorage.setItem("pinSkippedOnSetup", "true");
    }

    // Apply preferences immediately
    animationMode.set(data.animationQuality);
    themeSystem.setTheme(data.theme);
    companionManager.setCompanion(data.companion);
    cursorSystem.set(data.cursorStyle);

    // ✅ Mark setup complete and session active — FIXES the reset bug
    localStorage.setItem("setupComplete", "true");
    localStorage.setItem("session", "active");

    haptics.success();
    sounds.playSuccess();
    toast.success("Setup complete! Welcome to AttendX 🎉");
    setCompleted(true);
    setStep(TOTAL_STEPS);
  };

  const handleContinue = () => {
    setShowTrack3(true);
  };

  // ✅ Navigate to /app after intro — NOT /setup
  if (showTrack3) {
    return (
      <IntroExperience
        postLogin={false}
        onComplete={() => navigate("/app", { replace: true })}
      />
    );
  }

  const variants = {
    enter:  (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0, filter: "blur(8px)" }),
    center: { x: 0, opacity: 1, filter: "blur(0px)" },
    exit:   (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0, filter: "blur(8px)" }),
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 30% 40%, rgba(139,92,246,0.35) 0%, transparent 60%), radial-gradient(ellipse at 70% 60%, rgba(236,72,153,0.25) 0%, transparent 55%), linear-gradient(135deg, #0f0a1e 0%, #1a0a2e 40%, #0d1b3e 100%)" }}>

      {/* Ambient particles */}
      {Array.from({ length: 10 }).map((_, i) => (
        <motion.div key={i} className="absolute rounded-full pointer-events-none"
          style={{ width: Math.random() * 5 + 2, height: Math.random() * 5 + 2,
            left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
            background: `rgba(${i % 2 === 0 ? "167,139,250" : "244,114,182"}, 0.25)` }}
          animate={{ y: [0, -50, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 6 + Math.random() * 6, delay: Math.random() * 4, repeat: Infinity }} />
      ))}

      {/* Card */}
      <motion.div initial={{ opacity: 0, y: 40, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
        className="relative w-full max-w-md"
        style={{ background: "rgba(255,255,255,0.04)", backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.1)", borderRadius: "28px",
          boxShadow: "0 32px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06) inset, 0 1px 0 rgba(255,255,255,0.12) inset" }}>

        {/* Animated gradient border */}
        <div className="absolute inset-0 rounded-[28px] pointer-events-none"
          style={{ padding: "1px",
            background: "linear-gradient(135deg, rgba(167,139,250,0.4), rgba(244,114,182,0.3), rgba(56,189,248,0.2), rgba(167,139,250,0.4))",
            backgroundSize: "300% 300%", animation: "borderFlow 4s linear infinite",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude", WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor" }} />

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="text-white font-bold" style={{ fontSize: "1.4rem" }}>
              {step === TOTAL_STEPS ? "🎉 Welcome!" : "Create Account"}
            </motion.h1>
            {step < TOTAL_STEPS && (
              <p className="text-white/40 text-sm mt-1">Step {step} of {TOTAL_STEPS}</p>
            )}
          </div>

          {/* Progress Stepper */}
          {step < TOTAL_STEPS && (
            <div className="mb-10">
              <StepperProgress current={step} total={TOTAL_STEPS} />
            </div>
          )}

          {/* Step Content */}
          <div className="relative min-h-[280px]" style={{ overflow: "visible" }}>
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div key={step} custom={direction} variants={variants}
                initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                style={{ willChange: "transform, opacity, filter" }}>
                {step === 1 && (
                  <StepWelcome
                    name={userName}
                    acceptedTerms={acceptedTerms}
                    acceptedPrivacy={acceptedPrivacy}
                    onAcceptTerms={setAcceptedTerms}
                    onAcceptPrivacy={setAcceptedPrivacy}
                    showErrors={showLegalErrors}
                  />
                )}
                {step === 2 && <StepDetails data={data} onChange={updateField} />}
                {step === 3 && <StepSecurity data={data} onChange={updateField} />}
                {step === 4 && <StepTimetable data={data} onChange={updateField} />}
                {step === 5 && <StepPreferences data={data} onChange={(k, v) => updateField(k, v)} />}
                {step === 6 && (
                  <StepConfirmation
                    data={data}
                    onEdit={handleEdit}
                    acceptedTerms={acceptedTerms}
                    acceptedPrivacy={acceptedPrivacy}
                    onAcceptTerms={setAcceptedTerms}
                    onAcceptPrivacy={setAcceptedPrivacy}
                    showErrors={showLegalErrors}
                  />
                )}
                {step === 7 && <StepCompletion name={userName || "there"} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation Buttons */}
          <motion.div layout className="flex items-center justify-between mt-6 gap-3">
            {step < TOTAL_STEPS ? (
              <>
                <NavButton onClick={handleBack} disabled={step === 1} variant="ghost">
                  <ChevronLeft size={16} />Back
                </NavButton>
                <NavButton onClick={step === 6 ? handleComplete : handleNext} variant="primary">
                  {step === 6 ? (
                    <><Check size={16} />Finish Setup</>
                  ) : (
                    <>Next<ChevronRight size={16} /></>
                  )}
                </NavButton>
              </>
            ) : (
              <motion.div className="w-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
                <NavButton onClick={handleContinue} variant="primary">
                  <Sparkles size={16} />
                  Enter Dashboard
                  <ChevronRight size={16} />
                </NavButton>
              </motion.div>
            )}
          </motion.div>

          {/* Login link */}
          {step === 1 && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              className="text-center text-white/40 text-sm mt-4">
              Already have an account?{" "}
              <button type="button" onClick={() => navigate("/login")}
                className="text-purple-400 font-medium hover:text-purple-300 transition-colors">
                Login
              </button>
            </motion.p>
          )}
        </div>
      </motion.div>

      <style>{`
        @keyframes borderFlow {
          0%   { background-position: 0% 0%; }
          100% { background-position: 300% 300%; }
        }
      `}</style>
    </div>
  );
}
