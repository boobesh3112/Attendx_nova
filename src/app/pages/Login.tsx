import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { Eye, EyeOff, Lock, Fingerprint, Hash, Scan, Check, X } from "lucide-react";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { toast } from "sonner";
import { faceAuth } from "../utils/faceAuth";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { FaceScan } from "../components/FaceScan";
import { AnimatedPinBox } from "../components/AnimatedPinBox";
import { NumericKeypad } from "../components/NumericKeypad";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { GlowToggleButton } from "../components/GlowToggleButton";
import { AICompanion } from "../components/AICompanion";
import { PatternLock, patternAuth } from "../components/PatternLock";
import type { AssistantState } from "../utils/aiCompanion";

type LoginMethod = "password" | "pin" | "pattern" | "fingerprint" | "face";
type Mode = "signin" | "signup";

export function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("password");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState<string[]>(["", "", "", ""]);
  const [isErrorShaking, setIsErrorShaking] = useState(false);
  const [isPinSuccess, setIsPinSuccess] = useState(false);
  const [faceAuthAvailable, setFaceAuthAvailable] = useState(false);
  const [showFaceScan, setShowFaceScan] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [assistantState, setAssistantState] = useState<AssistantState>("idle");
  const [assistantMessage, setAssistantMessage] = useState<string | undefined>();
  const [failCount, setFailCount] = useState(0);
  const [isTypingPassword, setIsTypingPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const passwordTypingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLoginSuccess = useCallback(() => {
    localStorage.setItem("session", "active");
    navigate("/app", { replace: true });
  }, [navigate]);

  const animLevel = (() => {
    try {
      const saved = localStorage.getItem("animationLevel");
      if (saved === "off") return "off" as const;
      if (saved === "balanced") return "balanced" as const;
      return "high" as const;
    } catch {
      return "high" as const;
    }
  })();

  const [signupData, setSignupData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    checkFaceAuthAvailability();
    const existingUser = localStorage.getItem("user");
    if (!existingUser) {
      setMode("signup");
    }
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (isTypingPassword) {
      setAssistantState("hiding");
      setAssistantMessage(undefined);
      return;
    }
    if (focusedField === "username" || focusedField === "name" || focusedField === "email") {
      setAssistantState("curious");
      setAssistantMessage(undefined);
      return;
    }
    if (focusedField === "password" || focusedField === "signupPassword" || focusedField === "confirmPassword") {
      setAssistantState("attentive");
      setAssistantMessage(undefined);
      return;
    }
    if (loginMethod === "pin" && focusedField === null) {
      const filled = pin.filter(d => d !== "").length;
      if (filled === 4) setAssistantState("anticipating");
      else setAssistantState("watching");
      return;
    }
    if (loginMethod === "pattern") {
      setAssistantState("watching");
      setAssistantMessage("Draw your pattern~");
      return;
    }
    setAssistantState("idle");
  }, [isTypingPassword, focusedField, loginMethod, pin]);

  const prevPinFilled = useRef(0);
  useEffect(() => {
    const filled = pin.filter(d => d !== "").length;
    if (filled > prevPinFilled.current && filled < 4) {
      setAssistantState("excited");
      setTimeout(() => setAssistantState("watching"), 500);
    }
    if (filled === 4) setAssistantState("anticipating");
    prevPinFilled.current = filled;
  }, [pin]);

  const checkFaceAuthAvailability = async () => {
    const supported = await faceAuth.isSupported();
    setFaceAuthAvailable(supported);
  };

  const passwordRequirements = {
    length: signupData.password.length >= 8 && signupData.password.length <= 16,
    uppercase: /[A-Z]/.test(signupData.password),
    number: /[0-9]/.test(signupData.password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(signupData.password),
  };

  const allRequirementsMet = Object.values(passwordRequirements).every(Boolean);
  const passwordsMatch =
    signupData.password === signupData.confirmPassword &&
    signupData.confirmPassword !== "";

  const getPasswordStrength = () => {
    const metCount = Object.values(passwordRequirements).filter(Boolean).length;
    if (metCount === 0) return { label: "", color: "", width: "0%" };
    if (metCount <= 2) return { label: "Weak", color: "bg-red-500", width: "33%" };
    if (metCount === 3) return { label: "Medium", color: "bg-yellow-500", width: "66%" };
    return { label: "Strong", color: "bg-green-500", width: "100%" };
  };

  const strength = getPasswordStrength();

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    const rawUser = localStorage.getItem("user");
    if (!rawUser) {
      setIsLoading(false);
      setAssistantState("confused");
      setAssistantMessage("No account found! Please sign up first~");
      toast.error("No account found. Please create an account first.");
      sounds.playError();
      haptics.error();
      setTimeout(() => { setMode("signup"); setAssistantState("curious"); }, 1000);
      return;
    }
    const user = JSON.parse(rawUser);
    if (user.password === password) {
      setAssistantState("success");
      setAssistantMessage("Welcome back! 🎉");
      toast.success("Login successful!");
      sounds.playSuccess();
      haptics.success();
      setTimeout(() => setAssistantState("waving"), 900);
      await new Promise(resolve => setTimeout(resolve, 400));
      handleLoginSuccess();
    } else {
      setIsLoading(false);
      const newFail = failCount + 1;
      setFailCount(newFail);
      if (newFail >= 3) {
        setAssistantState("concerned");
        setAssistantMessage("Having trouble? Try resetting your password~");
      } else {
        setAssistantState("confused");
        setAssistantMessage("Hmm... that doesn't look right!");
      }
      setTimeout(() => setAssistantState("idle"), 3000);
      toast.error("Invalid password");
      haptics.error();
      sounds.playError();
    }
  };

  const handlePinLogin = async () => {
    const enteredPin = pin.join("");
    const savedPin = localStorage.getItem("userPin");
    if (enteredPin.length !== 4) return;
    haptics.light();
    sounds.playClick();
    if (savedPin === enteredPin) {
      setIsPinSuccess(true);
      setAssistantState("success");
      setAssistantMessage("Yes! Let's go! ✨");
      sounds.playSuccess();
      haptics.success();
      toast.success("Login successful!");
      setTimeout(() => setAssistantState("celebrating"), 600);
      setTimeout(() => setAssistantState("waving"), 900);
      setTimeout(() => { handleLoginSuccess(); }, 1200);
    } else {
      setIsErrorShaking(true);
      sounds.playError();
      haptics.error();
      const newFail = failCount + 1;
      setFailCount(newFail);
      if (newFail >= 3) {
        setAssistantState("concerned");
        setAssistantMessage("Try one more time! You've got this 💙");
      } else {
        setAssistantState("confused");
        setAssistantMessage("Oops! Try again~");
      }
      toast.error("Invalid PIN");
      setTimeout(() => {
        const clearDigits = async () => {
          for (let i = 3; i >= 0; i--) {
            await new Promise(resolve => setTimeout(resolve, 100));
            setPin(prev => {
              const newPin = [...prev];
              newPin[i] = "";
              return newPin;
            });
            haptics.light();
          }
          setIsErrorShaking(false);
          setAssistantState("watching");
        };
        clearDigits();
      }, 600);
    }
  };

  // ✅ FIXED — Real WebAuthn fingerprint login
  const handleFingerprintLogin = async () => {
    const storedId = localStorage.getItem("webauthn_credential");
    if (!storedId) {
      toast.error("No fingerprint registered. Please register in Profile → Security first.");
      sounds.playError();
      haptics.error();
      return;
    }
    setIsLoading(true);
    setAssistantState("anticipating");
    setAssistantMessage("Scanning fingerprint~");
    sounds.playClick();
    haptics.medium();
    try {
      const { authenticateWebAuthn } = await import("../utils/webAuthn");
      const result = await authenticateWebAuthn();
      if (result.success) {
        setAssistantState("success");
        setAssistantMessage("Welcome back! 🎉");
        toast.success("Fingerprint verified!");
        sounds.playSuccess();
        haptics.success();
        setTimeout(() => setAssistantState("waving"), 900);
        await new Promise(resolve => setTimeout(resolve, 400));
        handleLoginSuccess();
      } else {
        setIsLoading(false);
        setAssistantState("confused");
        setAssistantMessage("Fingerprint not recognized~");
        toast.error(result.error ?? "Fingerprint authentication failed.");
        sounds.playError();
        haptics.error();
        setTimeout(() => setAssistantState("idle"), 3000);
      }
    } catch {
      setIsLoading(false);
      toast.error("Fingerprint authentication failed. Try again.");
      sounds.playError();
      haptics.error();
    }
  };

  const handleFaceLogin = () => {
    if (!faceAuth.isEnabled()) {
      toast.error("Face ID not set up. Please register your face in Profile settings first.");
      sounds.playError();
      haptics.error();
      return;
    }
    setShowFaceScan(true);
    sounds.playClick();
    haptics.medium();
  };

  const handleFaceScanSuccess = () => {
    setShowFaceScan(false);
    toast.success("Face authentication successful!");
    sounds.playSuccess();
    haptics.success();
    setTimeout(() => { handleLoginSuccess(); }, 300);
  };

  const handleFaceScanCancel = () => {
    setShowFaceScan(false);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allRequirementsMet) {
      toast.error("Please meet all password requirements");
      haptics.error();
      sounds.playError();
      return;
    }
    if (!passwordsMatch) {
      toast.error("Passwords do not match");
      haptics.error();
      sounds.playError();
      return;
    }
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    localStorage.setItem("user", JSON.stringify({
      name: signupData.name,
      email: signupData.email,
      password: signupData.password,
    }));
    localStorage.setItem("session", "active");
    setAssistantState("success");
    setAssistantMessage("Account created! 🎉");
    setTimeout(() => setAssistantState("waving"), 800);
    toast.success("Account created successfully!");
    sounds.playSuccess();
    haptics.success();
    await new Promise(resolve => setTimeout(resolve, 400));
    navigate("/setup", { replace: true });
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (value.length > 0) {
      setIsTypingPassword(true);
      if (passwordTypingTimer.current) clearTimeout(passwordTypingTimer.current);
      passwordTypingTimer.current = setTimeout(() => {
        setIsTypingPassword(false);
      }, 1500);
    } else {
      setIsTypingPassword(false);
    }
  };

  const handleNumberPress = (num: string) => {
    if (isErrorShaking || isPinSuccess) return;
    const emptyIndex = pin.findIndex(digit => digit === "");
    if (emptyIndex !== -1) {
      setPin(prev => {
        const newPin = [...prev];
        newPin[emptyIndex] = num;
        return newPin;
      });
    }
  };

  const handleBackspace = () => {
    if (isErrorShaking || isPinSuccess) return;
    const lastFilledIndex = pin.findLastIndex(digit => digit !== "");
    if (lastFilledIndex !== -1) {
      setPin(prev => {
        const newPin = [...prev];
        newPin[lastFilledIndex] = "";
        return newPin;
      });
    }
  };

  useEffect(() => {
    if (loginMethod === "pin") {
      setPin(["", "", "", ""]);
      setIsErrorShaking(false);
      setIsPinSuccess(false);
    }
  }, [loginMethod]);

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4 overflow-hidden">
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-3 h-3 bg-white/20 rounded-full"
          initial={{
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
          }}
          animate={{ y: [null, Math.random() * window.innerHeight] }}
          transition={{
            duration: Math.random() * 15 + 10,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        />
      ))}

      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 w-full max-w-4xl relative z-10">

        {/* AI Companion */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, type: "spring", bounce: 0.3 }}
          className="flex-shrink-0"
        >
          <div
            className="glass rounded-3xl px-6 pt-8 pb-4 flex flex-col items-center shadow-2xl border border-white/20 relative overflow-hidden"
            style={{ minWidth: isMobile ? 160 : 220, background: "rgba(255,255,255,0.08)" }}
          >
            <div className="absolute inset-0 rounded-3xl pointer-events-none"
              style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(139,92,246,0.18) 0%, rgba(236,72,153,0.08) 50%, transparent 80%)" }}
            />
            <motion.div
              className="absolute inset-0 rounded-3xl pointer-events-none"
              style={{
                background: "linear-gradient(135deg, rgba(167,139,250,0.3) 0%, rgba(236,72,153,0.3) 100%)",
                maskImage: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                maskComposite: "exclude",
                WebkitMaskComposite: "xor",
                padding: "1px",
              }}
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
            <AICompanion
              state={assistantState}
              message={assistantMessage}
              animLevel={animLevel}
              pinFilled={pin.filter(d => d !== "").length}
              compact={isMobile}
            />
            <p className="text-white/60 text-xs mt-3 text-center font-medium relative z-10">
              AI Assistant
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="glass-strong rounded-3xl p-8 max-w-md w-full shadow-2xl"
        >
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-3xl font-bold text-white mb-2 text-center"
          >
            {mode === "signin" ? "Welcome Back" : "Create Account"}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-white/70 text-center mb-6"
          >
            {mode === "signin" ? "Login to your account" : "Join ClassRep Attendance Manager"}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="flex gap-3 mb-8"
          >
            <GlowToggleButton
              isActive={mode === "signin"}
              onClick={() => { setMode("signin"); haptics.light(); sounds.playClick(); }}
            >
              Sign In
            </GlowToggleButton>
            <GlowToggleButton
              isActive={mode === "signup"}
              onClick={() => { setMode("signup"); haptics.light(); sounds.playClick(); }}
            >
              Sign Up
            </GlowToggleButton>
          </motion.div>

          <AnimatePresence mode="wait">
            {mode === "signin" ? (
              <motion.div
                key="signin"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
              >
                {/* Login method selector */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="grid grid-cols-2 gap-3 mb-8"
                >
                  <motion.button
                    onClick={() => { setLoginMethod("password"); haptics.light(); sounds.playClick(); }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative py-3 rounded-xl flex items-center justify-center gap-2 transition-all overflow-hidden ${
                      loginMethod === "password" ? "bg-white text-purple-600 shadow-lg" : "glass text-white/70"
                    }`}
                  >
                    <AnimatedIcon icon={Lock} size={18} anim="scan" />
                    <span className="text-sm font-medium">Password</span>
                    {loginMethod === "password" && (
                      <motion.div layoutId="activeMethod" className="absolute inset-0 bg-white rounded-xl"
                        style={{ zIndex: -1 }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                  </motion.button>

                  <motion.button
                    onClick={() => { setLoginMethod("pin"); haptics.light(); sounds.playClick(); }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative py-3 rounded-xl flex items-center justify-center gap-2 transition-all overflow-hidden ${
                      loginMethod === "pin" ? "bg-white text-purple-600 shadow-lg" : "glass text-white/70"
                    }`}
                  >
                    <AnimatedIcon icon={Hash} size={18} anim="bounce" />
                    <span className="text-sm font-medium">PIN</span>
                    {loginMethod === "pin" && (
                      <motion.div layoutId="activeMethod" className="absolute inset-0 bg-white rounded-xl"
                        style={{ zIndex: -1 }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                  </motion.button>

                  {patternAuth.has() && (
                    <motion.button
                      onClick={() => { setLoginMethod("pattern"); haptics.light(); sounds.playClick(); }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`relative py-3 rounded-xl flex items-center justify-center gap-2 transition-all overflow-hidden ${
                        loginMethod === "pattern" ? "bg-white text-purple-600 shadow-lg" : "glass text-white/70"
                      }`}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <circle cx="5" cy="5" r="1.5"/><circle cx="12" cy="5" r="1.5"/><circle cx="19" cy="5" r="1.5"/>
                        <circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>
                        <circle cx="5" cy="19" r="1.5"/><circle cx="12" cy="19" r="1.5"/><circle cx="19" cy="19" r="1.5"/>
                        <path d="M5 5 L12 12 L19 5 L19 12 L12 19"/>
                      </svg>
                      <span className="text-sm font-medium">Pattern</span>
                      {loginMethod === "pattern" && (
                        <motion.div layoutId="activeMethod" className="absolute inset-0 bg-white rounded-xl"
                          style={{ zIndex: -1 }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                      )}
                    </motion.button>
                  )}

                  <motion.button
                    onClick={() => { setLoginMethod("face"); haptics.light(); sounds.playClick(); }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative py-3 rounded-xl flex items-center justify-center gap-2 transition-all overflow-hidden ${
                      loginMethod === "face" ? "bg-white text-purple-600 shadow-lg" : "glass text-white/70"
                    }`}
                  >
                    <AnimatedIcon icon={Scan} size={18} anim="scan" />
                    <span className="text-sm font-medium">Face ID</span>
                    {loginMethod === "face" && (
                      <motion.div layoutId="activeMethod" className="absolute inset-0 bg-white rounded-xl"
                        style={{ zIndex: -1 }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                  </motion.button>

                  <motion.button
                    onClick={() => {
                      setLoginMethod("fingerprint");
                      haptics.light();
                      sounds.playClick();
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative py-3 rounded-xl flex items-center justify-center gap-2 transition-all overflow-hidden ${
                      loginMethod === "fingerprint" ? "bg-white text-purple-600 shadow-lg" : "glass text-white/70"
                    }`}
                  >
                    <AnimatedIcon icon={Fingerprint} size={18} anim="pulse" />
                    <span className="text-sm font-medium">Touch ID</span>
                    {loginMethod === "fingerprint" && (
                      <motion.div layoutId="activeMethod" className="absolute inset-0 bg-white rounded-xl"
                        style={{ zIndex: -1 }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                  </motion.button>
                </motion.div>

                <AnimatePresence mode="wait">
                  {/* Password */}
                  {loginMethod === "password" && (
                    <motion.form
                      key="password"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      onSubmit={handlePasswordLogin}
                      className="space-y-6"
                    >
                      <div>
                        <label className="block text-white/90 mb-2">Password</label>
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            value={password}
                            onChange={e => handlePasswordChange(e.target.value)}
                            onFocus={() => setFocusedField("password")}
                            onBlur={() => { setFocusedField(null); setIsTypingPassword(false); }}
                            className="w-full px-4 py-3 rounded-xl glass text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                            placeholder="Enter your password"
                          />
                          <motion.button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            whileTap={{ scale: 0.85 }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                          >
                            <AnimatedIcon icon={showPassword ? EyeOff : Eye} size={20} anim="breathe" />
                          </motion.button>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-4 bg-white text-purple-600 rounded-xl font-semibold hover:bg-white/90 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                      >
                        {isLoading ? <LoadingSpinner size="sm" /> : "Login"}
                      </motion.button>
                    </motion.form>
                  )}

                  {/* PIN */}
                  {loginMethod === "pin" && (
                    <motion.div
                      key="pin"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="space-y-8"
                    >
                      <div>
                        <label className="block text-white/90 mb-6 text-center font-semibold text-lg">
                          Enter 4-Digit PIN
                        </label>
                        <motion.div
                          animate={isErrorShaking ? { x: [0, -10, 10, -10, 10, -5, 5, 0] } : {}}
                          transition={{ duration: 0.5 }}
                          className="flex justify-center gap-4 mb-4"
                        >
                          {pin.map((digit, index) => (
                            <AnimatedPinBox
                              key={index}
                              value={digit}
                              isFilled={digit !== ""}
                              isError={isErrorShaking}
                              isSuccess={isPinSuccess}
                              index={index}
                            />
                          ))}
                        </motion.div>
                        <p className="text-white/60 text-xs text-center mt-4">
                          {!localStorage.getItem("userPin")
                            ? "Set up your PIN in Profile settings"
                            : `${pin.filter(d => d !== "").length}/4 digits entered`}
                        </p>
                      </div>

                      <AnimatePresence>
                        {isPinSuccess && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: [0, 0.6, 0.3, 0], scale: [0.8, 1.5, 2, 2.5] }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 1.2, ease: "easeOut" }}
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background: "radial-gradient(circle, rgba(34,197,94,0.3) 0%, rgba(139,92,246,0.2) 50%, transparent 70%)",
                              zIndex: 1,
                            }}
                          />
                        )}
                      </AnimatePresence>

                      <NumericKeypad
                        onNumberPress={handleNumberPress}
                        onBackspace={handleBackspace}
                        disabled={isErrorShaking || isPinSuccess}
                      />

                      <motion.button
                        onClick={handlePinLogin}
                        disabled={pin.filter(d => d !== "").length !== 4 || isErrorShaking || isPinSuccess}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: pin.filter(d => d !== "").length === 4 ? 1 : 0.5, y: 0 }}
                        whileHover={pin.filter(d => d !== "").length === 4 && !isErrorShaking && !isPinSuccess
                          ? { scale: 1.02, boxShadow: "0 0 30px rgba(139,92,246,0.5)" } : {}}
                        whileTap={pin.filter(d => d !== "").length === 4 && !isErrorShaking && !isPinSuccess
                          ? { scale: 0.98 } : {}}
                        className="w-full py-4 bg-white text-purple-600 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden"
                      >
                        <span className="relative z-10">Confirm PIN</span>
                        {pin.filter(d => d !== "").length === 4 && !isErrorShaking && !isPinSuccess && (
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-r from-purple-100 to-pink-100"
                            initial={{ x: "-100%" }}
                            whileHover={{ x: "0%" }}
                            transition={{ duration: 0.3 }}
                          />
                        )}
                      </motion.button>
                    </motion.div>
                  )}

                  {/* Pattern */}
                  {loginMethod === "pattern" && (
                    <motion.div
                      key="pattern"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="py-4"
                    >
                      <PatternLock
                        mode="verify"
                        onComplete={drawn => {
                          if (patternAuth.verify(drawn)) {
                            setAssistantState("success");
                            setAssistantMessage("Pattern matched! 🔓");
                            toast.success("Login successful!");
                            sounds.playSuccess();
                            haptics.success();
                            setTimeout(handleLoginSuccess, 800);
                          } else {
                            sounds.playError();
                            haptics.error();
                            setAssistantState("confused");
                            setAssistantMessage("Wrong pattern, try again~");
                            toast.error("Incorrect pattern");
                            setTimeout(() => setAssistantState("idle"), 3000);
                          }
                        }}
                        onError={msg => toast.error(msg)}
                      />
                    </motion.div>
                  )}

                  {/* ✅ FIXED Fingerprint — Real WebAuthn */}
                  {loginMethod === "fingerprint" && (
                    <motion.div
                      key="fingerprint"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="text-center py-8"
                    >
                      <div className="relative w-32 h-32 mx-auto mb-6">
                        <motion.div
                          animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0, 0.3] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                          className="absolute inset-0 rounded-full border-4 border-purple-400"
                        />
                        <motion.div
                          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.3 }}
                          className="absolute inset-0 rounded-full border-4 border-pink-400"
                        />
                        <motion.div
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full flex items-center justify-center backdrop-blur-sm"
                          style={{ boxShadow: "0 0 40px rgba(139, 92, 246, 0.3)" }}
                        >
                          <Fingerprint size={64} className="text-white" />
                        </motion.div>
                        <motion.div
                          animate={{ opacity: [0.2, 0.5, 0.2] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: "radial-gradient(circle, rgba(139,92,246,0.4) 0%, transparent 70%)",
                            filter: "blur(20px)",
                          }}
                        />
                      </div>

                      {!localStorage.getItem("webauthn_credential") ? (
                        <div>
                          <p className="text-white font-semibold mb-2">
                            Fingerprint Not Registered
                          </p>
                          <p className="text-white/60 text-sm mb-6">
                            Register your fingerprint in Profile → Security first
                          </p>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate("/app/profile")}
                            className="relative px-6 py-3 glass rounded-xl font-medium text-sm border border-white/20 overflow-hidden group"
                          >
                            <span className="relative z-10 text-white/90 group-hover:text-white transition-colors">
                              Go to Profile Settings
                            </span>
                            <motion.div
                              className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20"
                              initial={{ x: "-100%" }}
                              whileHover={{ x: "0%" }}
                              transition={{ duration: 0.3 }}
                            />
                          </motion.button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-white font-semibold mb-2 text-lg">
                            {isLoading ? "Verifying..." : "Touch ID Ready"}
                          </p>
                          <p className="text-white/60 text-sm mb-6">
                            {isLoading
                              ? "Please complete biometric verification"
                              : "Tap the button to authenticate"}
                          </p>
                          <motion.button
                            whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(139,92,246,0.5)" }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleFingerprintLogin}
                            disabled={isLoading}
                            className="px-8 py-3.5 bg-white text-purple-600 rounded-xl font-semibold disabled:opacity-70"
                          >
                            {isLoading ? <LoadingSpinner size="sm" /> : "Scan Fingerprint"}
                          </motion.button>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Face ID */}
                  {loginMethod === "face" && (
                    <motion.div
                      key="face"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="text-center py-8"
                    >
                      <div className="relative w-32 h-32 mx-auto mb-6">
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                          className="absolute inset-0 rounded-full border-4 border-transparent"
                          style={{
                            borderTopColor: "rgba(139,92,246,0.8)",
                            borderRightColor: "rgba(236,72,153,0.4)",
                            filter: "drop-shadow(0 0 8px rgba(139,92,246,0.5))",
                          }}
                        />
                        <motion.div
                          animate={{ rotate: -360 }}
                          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                          className="absolute inset-2 rounded-full border-2 border-transparent"
                          style={{
                            borderTopColor: "rgba(236,72,153,0.6)",
                            filter: "drop-shadow(0 0 6px rgba(236,72,153,0.4))",
                          }}
                        />
                        <motion.div
                          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.6, 0.3] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: "radial-gradient(circle, rgba(139,92,246,0.4) 0%, transparent 70%)",
                            filter: "blur(20px)",
                          }}
                        />
                        <motion.div
                          animate={{ scale: [1, 1.04, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-4 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full flex items-center justify-center backdrop-blur-sm"
                          style={{ boxShadow: "inset 0 0 20px rgba(139,92,246,0.3)" }}
                        >
                          <Scan size={48} className="text-white" />
                        </motion.div>
                      </div>

                      {!faceAuth.isEnabled() ? (
                        <div>
                          <p className="text-white font-semibold mb-2">Face ID Not Set Up</p>
                          <p className="text-white/60 text-sm mb-6">
                            Register your face from Profile → Security settings first
                          </p>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate("/app/profile")}
                            className="relative px-6 py-3 glass rounded-xl font-medium text-sm border border-white/20 overflow-hidden group"
                          >
                            <span className="relative z-10 text-white/90 group-hover:text-white transition-colors">
                              Go to Profile Settings
                            </span>
                            <motion.div
                              className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20"
                              initial={{ x: "-100%" }}
                              whileHover={{ x: "0%" }}
                              transition={{ duration: 0.3 }}
                            />
                          </motion.button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-white font-semibold mb-2 text-lg">Face ID Authentication</p>
                          <p className="text-white/60 text-sm mb-6">
                            Position your face in front of the camera
                          </p>
                          <motion.button
                            whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(139,92,246,0.5)" }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleFaceLogin}
                            className="relative px-8 py-3.5 bg-white text-purple-600 rounded-xl font-semibold overflow-hidden group"
                          >
                            <span className="relative z-10">Start Face Scan</span>
                            <motion.div
                              className="absolute inset-0 bg-gradient-to-r from-purple-100 to-pink-100"
                              initial={{ x: "-100%" }}
                              whileHover={{ x: "0%" }}
                              transition={{ duration: 0.3 }}
                            />
                          </motion.button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

            ) : (
              // Signup Form
              <motion.div
                key="signup"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                <form onSubmit={handleSignupSubmit} className="space-y-6">
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
                    <label className="block text-white/90 mb-2">Full Name</label>
                    <input
                      type="text"
                      required
                      value={signupData.name}
                      onChange={e => setSignupData({ ...signupData, name: e.target.value })}
                      onFocus={() => setFocusedField("name")}
                      onBlur={() => setFocusedField(null)}
                      className="w-full px-4 py-3 rounded-xl glass text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                      placeholder="Enter your full name"
                    />
                  </motion.div>

                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
                    <label className="block text-white/90 mb-2">Email Address</label>
                    <input
                      type="email"
                      required
                      value={signupData.email}
                      onChange={e => setSignupData({ ...signupData, email: e.target.value })}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => setFocusedField(null)}
                      className="w-full px-4 py-3 rounded-xl glass text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                      placeholder="your@email.com"
                    />
                  </motion.div>

                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
                    <label className="block text-white/90 mb-2">Password</label>
                    <div className="relative">
                      <input
                        type={showSignupPassword ? "text" : "password"}
                        required
                        value={signupData.password}
                        onChange={e => {
                          setSignupData({ ...signupData, password: e.target.value });
                          if (e.target.value.length > 0) {
                            setIsTypingPassword(true);
                            if (passwordTypingTimer.current) clearTimeout(passwordTypingTimer.current);
                            passwordTypingTimer.current = setTimeout(() => setIsTypingPassword(false), 1500);
                          } else {
                            setIsTypingPassword(false);
                          }
                        }}
                        onFocus={() => setFocusedField("signupPassword")}
                        onBlur={() => { setFocusedField(null); setIsTypingPassword(false); }}
                        className="w-full px-4 py-3 rounded-xl glass text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                        placeholder="Create a strong password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                      >
                        <AnimatedIcon icon={showSignupPassword ? EyeOff : Eye} size={20} anim="breathe" />
                      </button>
                    </div>
                    {signupData.password && (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-white/70">Password Strength</span>
                          <span className={`font-medium ${
                            strength.label === "Strong" ? "text-green-400" :
                            strength.label === "Medium" ? "text-yellow-400" : "text-red-400"
                          }`}>{strength.label}</span>
                        </div>
                        <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: strength.width }}
                            className={`h-full ${strength.color}`}
                          />
                        </div>
                      </div>
                    )}
                  </motion.div>

                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
                    <label className="block text-white/90 mb-2">Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showSignupConfirmPassword ? "text" : "password"}
                        required
                        value={signupData.confirmPassword}
                        onChange={e => {
                          setSignupData({ ...signupData, confirmPassword: e.target.value });
                          if (e.target.value.length > 0) {
                            setIsTypingPassword(true);
                            if (passwordTypingTimer.current) clearTimeout(passwordTypingTimer.current);
                            passwordTypingTimer.current = setTimeout(() => setIsTypingPassword(false), 1500);
                          } else {
                            setIsTypingPassword(false);
                          }
                        }}
                        onFocus={() => setFocusedField("confirmPassword")}
                        onBlur={() => { setFocusedField(null); setIsTypingPassword(false); }}
                        className="w-full px-4 py-3 rounded-xl glass text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                        placeholder="Confirm your password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupConfirmPassword(!showSignupConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                      >
                        <AnimatedIcon icon={showSignupConfirmPassword ? EyeOff : Eye} size={20} anim="breathe" />
                      </button>
                    </div>
                  </motion.div>

                  {signupData.password && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2 p-4 glass rounded-xl">
                      <p className="text-white/90 text-sm font-medium mb-2">Requirements:</p>
                      <RequirementItem met={passwordRequirements.length} text="8-16 characters" />
                      <RequirementItem met={passwordRequirements.uppercase} text="1 uppercase letter" />
                      <RequirementItem met={passwordRequirements.number} text="1 number" />
                      <RequirementItem met={passwordRequirements.special} text="1 special symbol" />
                      <RequirementItem met={passwordsMatch} text="Passwords match" />
                    </motion.div>
                  )}

                  <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 bg-white text-purple-600 rounded-xl font-semibold hover:bg-white/90 transition-all disabled:opacity-70"
                  >
                    {isLoading ? <LoadingSpinner size="sm" /> : "Create Account"}
                  </motion.button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Face Scan Modal */}
        <FaceScan
          mode="authenticate"
          isOpen={showFaceScan}
          onSuccess={handleFaceScanSuccess}
          onCancel={handleFaceScanCancel}
        />
      </div>
    </div>
  );
}

function RequirementItem({ met, text }: { met: boolean; text: string }) {
  return (
    <motion.div
      initial={{ x: -10, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="flex items-center gap-2"
    >
      <div className={`w-5 h-5 rounded-full flex items-center justify-center ${met ? "bg-green-500" : "bg-white/20"}`}>
        {met
          ? <AnimatedIcon icon={Check} size={14} iconCls="text-white" anim="pulse" />
          : <AnimatedIcon icon={X} size={14} iconCls="text-white/50" anim="breathe" />
        }
      </div>
      <span className={`text-sm ${met ? "text-green-400" : "text-white/60"}`}>{text}</span>
    </motion.div>
  );
}
