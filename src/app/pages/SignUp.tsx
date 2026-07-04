import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence, useAnimationControls } from "motion/react";
import { Eye, EyeOff, Check, X, ChevronLeft, ChevronRight, User, Mail, Building2, BookOpen, GraduationCap, Lock, Hash, Palette, Sparkles, Edit3, PartyPopper, Bot, Zap } from "lucide-react";
import { toast } from "sonner";
import { validatePin, getPinStrengthColor, getPinStrengthBg, getPinStrengthWidth } from "../utils/pinStrength";
import { companionManager } from "../utils/aiCompanion";
import type { CompanionType } from "../utils/aiCompanion";
import confetti from "canvas-confetti";
import { themeSystem } from "../utils/themeSystem";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";
import { animationMode } from "../utils/animationMode";
import { IntroExperience } from "../components/IntroExperience";

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  // Step 2
  name: string;
  email: string;
  department: string;
  className: string;
  year: string;
  // Step 3
  password: string;
  confirmPassword: string;
  pin: string;
  pinSkipped: boolean;
  // Step 4
  companion: CompanionType;
  animationQuality: "off" | "balanced" | "high";
  theme: "dark" | "light" | "amoled";
}

const INITIAL_DATA: FormData = {
  name: "",
  email: "",
  department: "",
  className: "",
  year: "",
  password: "",
  confirmPassword: "",
  pin: "",
  pinSkipped: false,
  companion: "male",
  animationQuality: "high",
  theme: "dark",
};

const STEPS = [
  { id: 1, label: "Welcome" },
  { id: 2, label: "Details" },
  { id: 3, label: "Security" },
  { id: 4, label: "Preferences" },
  { id: 5, label: "Review" },
  { id: 6, label: "Done" },
];

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"];
const THEMES = [
  { id: "dark", label: "Dark", icon: "🌙" },
  { id: "light", label: "Light", icon: "☀️" },
  { id: "amoled", label: "AMOLED", icon: "⚫" },
] as const;

// ─── Password utilities ───────────────────────────────────────────────────────

function getPasswordStrength(password: string) {
  const reqs = {
    length: password.length >= 8 && password.length <= 24,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };
  const met = Object.values(reqs).filter(Boolean).length;
  if (met === 0) return { label: "", color: "bg-white/20", width: "0%", score: 0, reqs };
  if (met <= 2) return { label: "Weak", color: "bg-red-500", width: "33%", score: 1, reqs };
  if (met === 3) return { label: "Medium", color: "bg-yellow-500", width: "66%", score: 2, reqs };
  return { label: "Strong", color: "bg-emerald-500", width: "100%", score: 3, reqs };
}

// ─── Stepper Progress Bar ─────────────────────────────────────────────────────

function StepperProgress({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {STEPS.map((step, i) => {
        const done = current > step.id;
        const active = current === step.id;
        return (
          <div key={step.id} className="flex items-center">
            {/* Step circle */}
            <div className="relative flex flex-col items-center">
              <motion.div
                animate={{
                  scale: active ? 1.15 : 1,
                  boxShadow: active
                    ? "0 0 0 4px rgba(167,139,250,0.25), 0 0 20px rgba(167,139,250,0.4)"
                    : "none",
                }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="relative w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-300"
                style={{
                  background: done
                    ? "linear-gradient(135deg, #a78bfa, #f472b6)"
                    : active
                    ? "linear-gradient(135deg, rgba(167,139,250,0.4), rgba(244,114,182,0.4))"
                    : "rgba(255,255,255,0.07)",
                  border: active
                    ? "1.5px solid rgba(167,139,250,0.7)"
                    : done
                    ? "none"
                    : "1.5px solid rgba(255,255,255,0.15)",
                }}
              >
                <AnimatePresence mode="wait">
                  {done ? (
                    <motion.div
                      key="check"
                      initial={{ scale: 0, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0 }}
                      transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    >
                      <Check size={16} className="text-white" strokeWidth={2.5} />
                    </motion.div>
                  ) : (
                    <motion.span
                      key="num"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm font-semibold"
                      style={{ color: active ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.35)" }}
                    >
                      {step.id}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Label */}
              <span
                className="absolute -bottom-5 text-[10px] whitespace-nowrap transition-colors duration-300"
                style={{
                  color: active ? "rgba(167,139,250,0.9)" : done ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.25)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {i < STEPS.length - 1 && (
              <div className="relative w-8 h-0.5 mx-0.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-full"
                  animate={{ width: done ? "100%" : "0%" }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                  style={{
                    background: "linear-gradient(90deg, #a78bfa, #f472b6)",
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Input Field ─────────────────────────────────────────────────────────────

function Field({
  label,
  icon: Icon,
  children,
  delay = 0,
}: {
  label: string;
  icon: React.ElementType;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="space-y-1.5"
    >
      <label className="flex items-center gap-1.5 text-white/75 text-sm font-medium">
        <Icon size={14} className="opacity-70" />
        {label}
      </label>
      {children}
    </motion.div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
  suffix,
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  suffix?: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="relative">
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl text-white placeholder-white/35 focus:outline-none transition-all duration-200 pr-12"
        style={{
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)",
        }}
        onFocus={(e) => {
          (e.target as HTMLInputElement).style.border = "1px solid rgba(167,139,250,0.5)";
          (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px rgba(167,139,250,0.1), inset 0 1px 0 rgba(255,255,255,0.05)";
        }}
        onBlur={(e) => {
          (e.target as HTMLInputElement).style.border = "1px solid rgba(255,255,255,0.12)";
          (e.target as HTMLInputElement).style.boxShadow = "inset 0 1px 0 rgba(255,255,255,0.05)";
        }}
      />
      {suffix && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">{suffix}</div>
      )}
    </div>
  );
}

function SelectInput({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-4 py-3 rounded-xl text-white focus:outline-none transition-all duration-200 appearance-none"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)",
        color: value ? "white" : "rgba(255,255,255,0.35)",
      }}
    >
      {placeholder && <option value="" style={{ background: "#1a0a2e", color: "rgba(255,255,255,0.4)" }}>{placeholder}</option>}
      {options.map((o) => (
        <option key={o} value={o} style={{ background: "#1a0a2e", color: "white" }}>{o}</option>
      ))}
    </select>
  );
}

// ─── PIN Input ────────────────────────────────────────────────────────────────

function PinInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const digits = value.split("").concat(Array(4 - value.length).fill(""));

  const handleKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (/^\d$/.test(e.key) && value.length < 4) {
      onChange(value + e.key);
    } else if (e.key === "Backspace") {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div
      className="flex gap-3 justify-center focus:outline-none"
      tabIndex={0}
      onKeyDown={handleKey}
      role="group"
      aria-label="PIN input"
    >
      {digits.map((d, i) => {
        const filled = i < value.length;
        return (
          <motion.div
            key={i}
            animate={{
              scale: filled ? [1, 1.15, 1] : 1,
              boxShadow: filled
                ? "0 0 12px rgba(167,139,250,0.5)"
                : "none",
            }}
            transition={{ duration: 0.2 }}
            className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-bold transition-colors duration-200"
            style={{
              background: filled ? "rgba(167,139,250,0.2)" : "rgba(255,255,255,0.05)",
              border: filled
                ? "1.5px solid rgba(167,139,250,0.6)"
                : "1.5px solid rgba(255,255,255,0.12)",
              opacity: disabled ? 0.4 : 1,
            }}
          >
            {filled ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-3 h-3 rounded-full bg-purple-400"
              />
            ) : null}
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Companion Option ─────────────────────────────────────────────────────────

function CompanionOption({
  id,
  label,
  emoji,
  selected,
  onSelect,
}: {
  id: CompanionType;
  label: string;
  emoji: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
      onClick={onSelect}
      className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-200 focus:outline-none"
      style={{
        background: selected ? "rgba(167,139,250,0.18)" : "rgba(255,255,255,0.05)",
        border: selected ? "1.5px solid rgba(167,139,250,0.6)" : "1.5px solid rgba(255,255,255,0.1)",
        boxShadow: selected ? "0 0 20px rgba(167,139,250,0.25)" : "none",
      }}
      aria-pressed={selected}
    >
      <span className="text-3xl">{emoji}</span>
      <span className="text-sm font-medium" style={{ color: selected ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.6)" }}>
        {label}
      </span>
      {selected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-5 h-5 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #a78bfa, #f472b6)" }}
        >
          <Check size={12} className="text-white" strokeWidth={3} />
        </motion.div>
      )}
    </motion.button>
  );
}

// ─── Step Content Components ─────────────────────────────────────────────────

function StepWelcome({ name }: { name?: string }) {
  return (
    <motion.div
      className="text-center space-y-6 py-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        className="text-7xl mx-auto w-24 h-24 flex items-center justify-center"
      >
        🎓
      </motion.div>

      <div className="space-y-3">
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-white font-bold"
          style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)" }}
        >
          Welcome{name ? `, ${name.split(" ")[0]}` : ""}!
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="text-white/60 leading-relaxed max-w-xs mx-auto"
          style={{ fontSize: "0.95rem" }}
        >
          Let's set up your ClassRep account in just a few quick steps. Your dashboard awaits.
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="flex flex-col gap-2 max-w-xs mx-auto"
      >
        {[
          { icon: "👤", text: "Personal details" },
          { icon: "🔐", text: "Security setup" },
          { icon: "🎨", text: "Your preferences" },
        ].map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.1 }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-left"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <span className="text-lg">{item.icon}</span>
            <span className="text-white/70 text-sm">{item.text}</span>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}

function StepDetails({
  data,
  onChange,
}: {
  data: FormData;
  onChange: (k: keyof FormData, v: string) => void;
}) {
  return (
    <div className="space-y-4">
      <Field label="Full Name" icon={User} delay={0.05}>
        <TextInput
          value={data.name}
          onChange={(v) => onChange("name", v)}
          placeholder="Enter your full name"
          required
        />
      </Field>

      <Field label="Email Address" icon={Mail} delay={0.1}>
        <TextInput
          value={data.email}
          onChange={(v) => onChange("email", v)}
          placeholder="you@example.com"
          type="email"
          required
        />
      </Field>

      <Field label="Department" icon={Building2} delay={0.15}>
        <TextInput
          value={data.department}
          onChange={(v) => onChange("department", v)}
          placeholder="e.g. Computer Science"
          required
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Class" icon={BookOpen} delay={0.2}>
          <TextInput
            value={data.className}
            onChange={(v) => onChange("className", v)}
            placeholder="e.g. CS-A"
            required
          />
        </Field>

        <Field label="Year" icon={GraduationCap} delay={0.25}>
          <SelectInput
            value={data.year}
            onChange={(v) => onChange("year", v)}
            options={YEARS}
            placeholder="Select year"
          />
        </Field>
      </div>
    </div>
  );
}

function StepSecurity({
  data,
  onChange,
}: {
  data: FormData;
  onChange: (k: keyof FormData, v: string | boolean) => void;
}) {
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const strength = getPasswordStrength(data.password);
  const passwordsMatch = data.password === data.confirmPassword && data.confirmPassword !== "";
  const pinValidation = data.pin.length === 4 ? validatePin(data.pin) : null;

  return (
    <div className="space-y-4">
      {/* Password */}
      <Field label="Password" icon={Lock} delay={0.05}>
        <TextInput
          value={data.password}
          onChange={(v) => onChange("password", v)}
          placeholder="Create a strong password"
          type={showPwd ? "text" : "password"}
          required
          suffix={
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              className="text-white/50 hover:text-white/80 transition-colors"
            >
              {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />
        {data.password && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="space-y-1.5 mt-1">
            <div className="flex justify-between text-xs">
              <span className="text-white/50">Strength</span>
              <span className={strength.label === "Strong" ? "text-emerald-400" : strength.label === "Medium" ? "text-yellow-400" : "text-red-400"}>
                {strength.label}
              </span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${strength.color}`}
                animate={{ width: strength.width }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <div className="grid grid-cols-2 gap-1 mt-2">
              {[
                { met: strength.reqs.length, text: "8–24 characters" },
                { met: strength.reqs.uppercase, text: "Uppercase letter" },
                { met: strength.reqs.number, text: "Number" },
                { met: strength.reqs.special, text: "Special symbol" },
              ].map((req, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 ${req.met ? "bg-emerald-500" : "bg-white/10"}`}>
                    {req.met && <Check size={9} className="text-white" strokeWidth={3} />}
                  </div>
                  <span className={`text-xs ${req.met ? "text-emerald-400" : "text-white/40"}`}>{req.text}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </Field>

      {/* Confirm password */}
      <Field label="Confirm Password" icon={Lock} delay={0.1}>
        <TextInput
          value={data.confirmPassword}
          onChange={(v) => onChange("confirmPassword", v)}
          placeholder="Repeat your password"
          type={showConfirm ? "text" : "password"}
          required
          suffix={
            data.confirmPassword ? (
              <div className={passwordsMatch ? "text-emerald-400" : "text-red-400"}>
                {passwordsMatch ? <Check size={18} strokeWidth={2.5} /> : <X size={18} strokeWidth={2.5} />}
              </div>
            ) : (
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-white/50 hover:text-white/80">
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            )
          }
        />
      </Field>

      {/* PIN section */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-2xl p-4 space-y-3"
        style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash size={15} className="text-purple-400" />
            <span className="text-white/80 text-sm font-medium">4-Digit PIN</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange("pinSkipped", !data.pinSkipped);
              if (!data.pinSkipped) onChange("pin", "");
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: data.pinSkipped ? "rgba(167,139,250,0.15)" : "rgba(255,255,255,0.06)",
              border: data.pinSkipped ? "1px solid rgba(167,139,250,0.4)" : "1px solid rgba(255,255,255,0.1)",
              color: data.pinSkipped ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.5)",
            }}
          >
            {data.pinSkipped ? "Skipped" : "Skip PIN"}
          </button>
        </div>

        <AnimatePresence>
          {!data.pinSkipped && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <p className="text-white/40 text-xs text-center">Click the boxes then type digits on your keyboard</p>
              <PinInput value={data.pin} onChange={(v) => onChange("pin", v)} />

              {/* PIN strength */}
              {data.pin.length === 4 && pinValidation && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-1.5"
                >
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${getPinStrengthBg(pinValidation.strength)}`}
                      animate={{ width: getPinStrengthWidth(pinValidation.strength) }}
                      transition={{ duration: 0.4 }}
                    />
                  </div>
                  <p className={`text-center text-xs ${getPinStrengthColor(pinValidation.strength)}`}>
                    {pinValidation.message}
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {data.pinSkipped && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-white/40 text-xs text-center"
          >
            You can set a PIN later in Profile settings.
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}

function StepPreferences({
  data,
  onChange,
}: {
  data: FormData;
  onChange: (k: keyof FormData, v: string) => void;
}) {
  const companions: Array<{ id: CompanionType; label: string; emoji: string }> = [
    { id: "male", label: "Alex", emoji: "🧑" },
    { id: "female", label: "Aria", emoji: "👩" },
    { id: "robot", label: "Cypher", emoji: "🤖" },
    { id: "minimal", label: "Dot", emoji: "⚫" },
  ];

  const animOptions: Array<{ id: "off" | "balanced" | "high"; label: string; desc: string; icon: React.ElementType }> = [
    { id: "off", label: "Off", desc: "No animations", icon: X },
    { id: "balanced", label: "Balanced", desc: "Smooth & efficient", icon: Zap },
    { id: "high", label: "High", desc: "Full 144 FPS", icon: Sparkles },
  ];

  return (
    <div className="space-y-5">
      {/* AI Companion */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <p className="text-white/70 text-sm font-medium mb-3 flex items-center gap-2">
          <Bot size={15} className="text-purple-400" />
          AI Companion
        </p>
        <div className="grid grid-cols-4 gap-2">
          {companions.map((c) => (
            <CompanionOption
              key={c.id}
              id={c.id}
              label={c.label}
              emoji={c.emoji}
              selected={data.companion === c.id}
              onSelect={() => onChange("companion", c.id)}
            />
          ))}
        </div>
      </motion.div>

      {/* Animation Quality */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <p className="text-white/70 text-sm font-medium mb-3 flex items-center gap-2">
          <Sparkles size={15} className="text-purple-400" />
          Animation Quality
        </p>
        <div className="grid grid-cols-3 gap-2">
          {animOptions.map(({ id, label, desc, icon: Icon }) => (
            <motion.button
              key={id}
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onChange("animationQuality", id)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
              style={{
                background: data.animationQuality === id ? "rgba(167,139,250,0.18)" : "rgba(255,255,255,0.04)",
                border: data.animationQuality === id ? "1.5px solid rgba(167,139,250,0.5)" : "1.5px solid rgba(255,255,255,0.08)",
              }}
            >
              <Icon size={18} style={{ color: data.animationQuality === id ? "#a78bfa" : "rgba(255,255,255,0.4)" }} />
              <span className="text-xs font-semibold" style={{ color: data.animationQuality === id ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.6)" }}>{label}</span>
              <span className="text-[10px] text-white/35 text-center leading-tight">{desc}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Theme */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <p className="text-white/70 text-sm font-medium mb-3 flex items-center gap-2">
          <Palette size={15} className="text-purple-400" />
          Theme
        </p>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ id, label, icon }) => (
            <motion.button
              key={id}
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onChange("theme", id)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
              style={{
                background: data.theme === id ? "rgba(167,139,250,0.18)" : "rgba(255,255,255,0.04)",
                border: data.theme === id ? "1.5px solid rgba(167,139,250,0.5)" : "1.5px solid rgba(255,255,255,0.08)",
              }}
            >
              <span className="text-2xl">{icon}</span>
              <span className="text-xs font-semibold" style={{ color: data.theme === id ? "rgba(167,139,250,0.9)" : "rgba(255,255,255,0.6)" }}>{label}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function StepConfirmation({
  data,
  onEdit,
}: {
  data: FormData;
  onEdit: (step: number) => void;
}) {
  const sections = [
    {
      step: 2,
      title: "Personal Details",
      items: [
        { label: "Name", value: data.name },
        { label: "Email", value: data.email },
        { label: "Department", value: data.department },
        { label: "Class", value: data.className },
        { label: "Year", value: data.year },
      ],
    },
    {
      step: 3,
      title: "Security",
      items: [
        { label: "Password", value: "••••••••" },
        { label: "PIN", value: data.pinSkipped ? "Not set (set later in Profile)" : `••••` },
      ],
    },
    {
      step: 4,
      title: "Preferences",
      items: [
        { label: "Companion", value: { male: "Alex 🧑", female: "Aria 👩", robot: "Cypher 🤖", minimal: "Dot ⚫", none: "None" }[data.companion] },
        { label: "Animation", value: { off: "Off", balanced: "Balanced", high: "High" }[data.animationQuality] },
        { label: "Theme", value: { dark: "Dark 🌙", light: "Light ☀️", amoled: "AMOLED ⚫" }[data.theme] },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      {sections.map((section, si) => (
        <motion.div
          key={section.step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: si * 0.08 }}
          className="rounded-2xl p-4"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-white/80 text-sm font-semibold">{section.title}</span>
            <button
              type="button"
              onClick={() => onEdit(section.step)}
              className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 transition-colors"
            >
              <Edit3 size={12} />
              Edit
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
    </div>
  );
}

function StepCompletion({ name }: { name: string }) {
  const controls = useAnimationControls();

  useEffect(() => {
    // Trigger confetti
    const fire = () => {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { x: 0.5, y: 0.6 },
        colors: ["#a78bfa", "#f472b6", "#38bdf8", "#34d399"],
        zIndex: 9999,
      });
    };
    const t1 = setTimeout(fire, 200);
    const t2 = setTimeout(fire, 800);
    const t3 = setTimeout(() => {
      confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0 }, colors: ["#a78bfa", "#f472b6"] });
      confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1 }, colors: ["#38bdf8", "#34d399"] });
    }, 1200);

    controls.start({ rotate: [0, 10, -10, 10, 0], scale: [1, 1.15, 1] });
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [controls]);

  return (
    <motion.div
      className="text-center space-y-5 py-4"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
    >
      {/* Animated checkmark */}
      <motion.div
        animate={controls}
        transition={{ duration: 0.8, ease: "easeInOut" }}
        className="w-24 h-24 mx-auto rounded-full flex items-center justify-center relative"
        style={{
          background: "linear-gradient(135deg, rgba(167,139,250,0.25), rgba(244,114,182,0.25))",
          border: "2px solid rgba(167,139,250,0.5)",
          boxShadow: "0 0 40px rgba(167,139,250,0.3)",
        }}
      >
        <motion.div
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }}
        >
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <motion.path
              d="M10 24L20 34L38 14"
              stroke="url(#checkGrad)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.4, duration: 0.7, ease: "easeOut" }}
            />
            <defs>
              <linearGradient id="checkGrad" x1="10" y1="24" x2="38" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#a78bfa" />
                <stop offset="1" stopColor="#f472b6" />
              </linearGradient>
            </defs>
          </svg>
        </motion.div>

        {/* Glow ring */}
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{
            border: "2px solid rgba(167,139,250,0.4)",
          }}
        />
      </motion.div>

      <div className="space-y-2">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="flex items-center justify-center gap-2"
        >
          <PartyPopper className="text-yellow-400" size={20} />
          <h2 className="text-white font-bold" style={{ fontSize: "1.6rem" }}>
            You're all set!
          </h2>
          <PartyPopper className="text-yellow-400" size={20} />
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55 }}
          className="text-white/60 leading-relaxed"
        >
          Welcome aboard, <span className="text-purple-300 font-medium">{name.split(" ")[0]}</span>! Your ClassRep journey starts now.
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="grid grid-cols-3 gap-3 max-w-xs mx-auto"
      >
        {["📊 Analytics", "👥 Students", "📅 Timetable"].map((item) => (
          <div
            key={item}
            className="px-2 py-2 rounded-xl text-center text-xs text-white/60"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {item}
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}

// ─── Nav Button ───────────────────────────────────────────────────────────────

function NavButton({
  onClick,
  disabled,
  variant,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  variant: "primary" | "ghost";
  children: React.ReactNode;
}) {
  if (variant === "ghost") {
    return (
      <motion.button
        type="button"
        whileHover={{ scale: disabled ? 1 : 1.04 }}
        whileTap={{ scale: disabled ? 1 : 0.97 }}
        onClick={onClick}
        disabled={disabled}
        className="flex items-center gap-1.5 px-5 py-3 rounded-xl text-sm font-medium transition-colors"
        style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          color: disabled ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.65)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        {children}
      </motion.button>
    );
  }
  return (
    <motion.button
      type="button"
      whileHover={{ scale: disabled ? 1 : 1.04 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1.5 px-6 py-3 rounded-xl text-sm font-semibold transition-all"
      style={{
        background: disabled
          ? "rgba(167,139,250,0.15)"
          : "linear-gradient(135deg, #a78bfa, #f472b6)",
        color: disabled ? "rgba(255,255,255,0.3)" : "white",
        cursor: disabled ? "not-allowed" : "pointer",
        boxShadow: disabled ? "none" : "0 4px 20px rgba(167,139,250,0.35)",
      }}
    >
      {children}
    </motion.button>
  );
}

// ─── Main SignUp Component ────────────────────────────────────────────────────

export function SignUp() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = back
  const [data, setData] = useState<FormData>(INITIAL_DATA);
  const [completed, setCompleted] = useState(false);
  // Track 3: show IntroExperience after account creation before /setup
  const [showTrack3, setShowTrack3] = useState(false);

  const updateField = useCallback((k: keyof FormData, v: string | boolean) => {
    setData((prev) => ({ ...prev, [k]: v }));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && step < 6 && !completed) handleNext();
      if (e.key === "ArrowLeft" && step > 1 && step < 6) handleBack();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const validateStep = (): boolean => {
    switch (step) {
      case 1:
        return true;
      case 2:
        if (!data.name.trim()) { toast.error("Please enter your name"); return false; }
        if (!data.email.trim()) { toast.error("Please enter your email"); return false; }
        if (!/\S+@\S+\.\S+/.test(data.email)) { toast.error("Enter a valid email address"); return false; }
        if (!data.department.trim()) { toast.error("Please enter your department"); return false; }
        if (!data.className.trim()) { toast.error("Please enter your class"); return false; }
        if (!data.year) { toast.error("Please select your year"); return false; }
        return true;
      case 3: {
        const s = getPasswordStrength(data.password);
        if (s.score < 2) { toast.error("Password is too weak"); return false; }
        if (data.password !== data.confirmPassword) { toast.error("Passwords do not match"); return false; }
        if (!data.pinSkipped && data.pin.length === 4) {
          const pv = validatePin(data.pin);
          if (!pv.isValid) { toast.error(pv.message); return false; }
        }
        if (!data.pinSkipped && data.pin.length > 0 && data.pin.length < 4) {
          toast.error("Enter all 4 PIN digits or skip PIN"); return false;
        }
        return true;
      }
      case 4:
        return true;
      case 5:
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (!validateStep()) return;
    haptics.light();
    sounds.playClick();
    setDirection(1);
    setStep((s) => Math.min(s + 1, 6));
  };

  const handleBack = () => {
    haptics.light();
    sounds.playClick();
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleEdit = (targetStep: number) => {
    setDirection(-1);
    setStep(targetStep);
  };

  const handleComplete = () => {
    // Persist user data
    localStorage.setItem("user", JSON.stringify({
      name: data.name,
      email: data.email,
      department: data.department,
      class: data.className,
      year: data.year,
      password: data.password,
      companion: data.companion,
      animationQuality: data.animationQuality,
      theme: data.theme,
    }));
    // Save PIN to "userPin" so Profile's ChangePINModal can detect it correctly
    if (!data.pinSkipped && data.pin.length === 4) {
      localStorage.setItem("userPin", data.pin);
    } else {
      localStorage.removeItem("userPin");
      localStorage.setItem("pinSkippedOnSetup", "true");
    }
    // Use animationMode utility so all components pick up the change immediately
    animationMode.set(data.animationQuality);
    // Apply theme immediately via themeSystem (uses "app-theme-mode" key)
    themeSystem.setTheme(data.theme);
    companionManager.setCompanion(data.companion);

    haptics.success();
    sounds.playSuccess();
    toast.success("Account created! Setting up your dashboard…");
    setCompleted(true);
    setStep(6); // ← advance to celebration screen so "Continue to Setup" button appears
  };

  const handleContinue = () => {
    // Show Track 3 (Let's Begin) before entering setup
    setShowTrack3(true);
  };

  // Track 3 gate — render IntroExperience fullscreen then navigate
  if (showTrack3) {
    return (
      <IntroExperience
        postLogin={false}
        onComplete={() => navigate("/setup")}
      />
    );
  }

  const variants = {
    enter: (d: number) => ({
      x: d > 0 ? 60 : -60,
      opacity: 0,
      filter: "blur(8px)",
    }),
    center: {
      x: 0,
      opacity: 1,
      filter: "blur(0px)",
    },
    exit: (d: number) => ({
      x: d > 0 ? -60 : 60,
      opacity: 0,
      filter: "blur(8px)",
    }),
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 30% 40%, rgba(139,92,246,0.35) 0%, transparent 60%), radial-gradient(ellipse at 70% 60%, rgba(236,72,153,0.25) 0%, transparent 55%), linear-gradient(135deg, #0f0a1e 0%, #1a0a2e 40%, #0d1b3e 100%)",
      }}
    >
      {/* Ambient particles */}
      {Array.from({ length: 10 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: Math.random() * 5 + 2,
            height: Math.random() * 5 + 2,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            background: `rgba(${i % 2 === 0 ? "167,139,250" : "244,114,182"}, 0.25)`,
          }}
          animate={{ y: [0, -50, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 6 + Math.random() * 6, delay: Math.random() * 4, repeat: Infinity }}
        />
      ))}

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
        className="relative w-full max-w-md"
        style={{
          background: "rgba(255,255,255,0.04)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "28px",
          boxShadow: "0 32px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06) inset, 0 1px 0 rgba(255,255,255,0.12) inset",
        }}
      >
        {/* Gradient animated border */}
        <div
          className="absolute inset-0 rounded-[28px] pointer-events-none"
          style={{
            padding: "1px",
            background: "linear-gradient(135deg, rgba(167,139,250,0.4), rgba(244,114,182,0.3), rgba(56,189,248,0.2), rgba(167,139,250,0.4))",
            backgroundSize: "300% 300%",
            animation: "borderFlow 4s linear infinite",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
            WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
          }}
        />

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <motion.h1
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-white font-bold"
              style={{ fontSize: "1.4rem" }}
            >
              {step === 6 ? "🎉 Welcome!" : "Create Account"}
            </motion.h1>
            {step < 6 && (
              <p className="text-white/40 text-sm mt-1">Step {step} of {STEPS.length}</p>
            )}
          </div>

          {/* Progress Stepper */}
          {step < 6 && (
            <div className="mb-10">
              <StepperProgress current={step} total={STEPS.length} />
            </div>
          )}

          {/* Step Content */}
          <div className="relative min-h-[280px]" style={{ overflow: "visible" }}>
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                style={{ willChange: "transform, opacity, filter" }}
              >
                {step === 1 && <StepWelcome name={data.name} />}
                {step === 2 && <StepDetails data={data} onChange={updateField} />}
                {step === 3 && <StepSecurity data={data} onChange={updateField} />}
                {step === 4 && <StepPreferences data={data} onChange={(k, v) => updateField(k, v)} />}
                {step === 5 && <StepConfirmation data={data} onEdit={handleEdit} />}
                {step === 6 && <StepCompletion name={data.name} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation Buttons */}
          <motion.div
            layout
            className="flex items-center justify-between mt-6 gap-3"
          >
            {step < 6 ? (
              <>
                <NavButton
                  onClick={handleBack}
                  disabled={step === 1}
                  variant="ghost"
                >
                  <ChevronLeft size={16} />
                  Back
                </NavButton>

                <NavButton
                  onClick={step === 5 ? handleComplete : handleNext}
                  variant="primary"
                >
                  {step === 5 ? (
                    <>
                      <Check size={16} />
                      Create Account
                    </>
                  ) : (
                    <>
                      Next
                      <ChevronRight size={16} />
                    </>
                  )}
                </NavButton>
              </>
            ) : (
              <motion.div
                className="w-full"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
              >
                <NavButton onClick={handleContinue} variant="primary">
                  <Sparkles size={16} />
                  Continue to Setup
                  <ChevronRight size={16} />
                </NavButton>
              </motion.div>
            )}
          </motion.div>

          {/* Login link */}
          {step === 1 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-center text-white/40 text-sm mt-4"
            >
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="text-purple-400 font-medium hover:text-purple-300 transition-colors"
              >
                Login
              </button>
            </motion.p>
          )}
        </div>
      </motion.div>

      <style>{`
        @keyframes borderFlow {
          0% { background-position: 0% 0%; }
          100% { background-position: 300% 300%; }
        }
      `}</style>
    </div>
  );
}
