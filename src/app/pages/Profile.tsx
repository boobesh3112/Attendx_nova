import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Moon, Sun, Lock, Smartphone, LogOut, Calendar, Download,
  Upload, Volume2, VolumeX, Vibrate, Edit, Eye, EyeOff, X,
  CheckCircle, Archive, Clock, Camera, AlertTriangle, User,
  Phone, GraduationCap, BookOpen, Scan, Zap, Copy, ExternalLink,
  Sparkles, Timer, HelpCircle, Star, Pin, Heart, Bell, BellOff, Fingerprint, Share2, HardDrive, ShieldCheck, Key, ChevronRight, Info, Palette, Database, Layers,
  History, Monitor, Tablet, Trash2, AlarmClock, RefreshCw, Pencil, Check, Plus, ChevronDown, Smartphone as SmartphoneIcon, Activity, Vibrate as VibrateIcon, MousePointer,
} from "lucide-react";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import { storage } from "../utils/storage";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { tts } from "../utils/tts";
import { faceAuth } from "../utils/faceAuth";
import { themeSystem, type ThemeMode } from "../utils/themeSystem";
import { isDynamicModeEnabled, setDynamicModeEnabled } from "../utils/dynamicTheme";
import { FaceScan } from "../components/FaceScan";
import { format } from "date-fns";
import { animationMode, type AnimationMode } from "../utils/animationMode";
import { useCursorType, CURSOR_OPTIONS } from "../utils/cursorSystem";
import { getAutoLogoutTimeout, setAutoLogoutTimeout, type LogoutTimeout } from "../hooks/useAutoLogout";
import { ElasticSlider } from "../components/ElasticSlider";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { SuccessAnimation } from "../components/SuccessAnimation";
import { companionManager, type CompanionType } from "../utils/aiCompanion";
import { PremiumToggle } from "../components/PremiumToggle";
import { CopyButton } from "../components/CopyButton";
import { PatternLock, patternAuth } from "../components/PatternLock";
import {
  isWebAuthnSupported,
  isWebAuthnRegistered,
  isHttps,
  registerWebAuthn,
  clearStoredCredential,
} from "../utils/webAuthn";
import { Modal } from "../components/Modal";
import { BottomSheet } from "../components/BottomSheet";
import { SocialCards } from "../components/SocialCards";
import { StorageUsage } from "../components/StorageUsage";
import { SuccessCheckmark } from "../components/SuccessCheckmark";
import { DownloadButton, UploadButton, ShareButton } from "../components/AnimatedAction";
import { Tooltip } from "../components/Tooltip";
import { QRCodeSVG } from "qrcode.react";
import {
  pushNotifications,
  isNotificationsEnabled,
  isBrowserSupported as isNotifBrowserSupported,
  getPermissionState,
} from "../utils/pushNotifications";
import {
  createBackup,
  downloadBackup,
  parseBackupFile,
  restoreFromBackup,
  formatBytes,
  formatBackupDate,
} from "../utils/backupRestore";
import {
  backupHistory,
  useBackupHistory,
  getBackupReminderSettings,
  setBackupReminderSettings,
  isBackupOverdue,
  snoozeBackupReminder,
  dismissBackupReminder,
  recordBackupDone,
  type BackupRecord,
} from "../utils/backupHistory";
import { useLoginHistory, loginHistory, sessionDuration } from "../utils/loginHistory";
import {
  useShakeSettings,
  ACTION_LABELS,
  ACTION_EMOJIS,
  requestMotionPermission,
  type ShakeAction,
  type ShakeSensitivity,
} from "../utils/shakeGestures";
import { activityLog } from "../utils/activityLog";

// Safe localStorage helpers
const getUser = () => {
  try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
};
const getSetup = () => {
  try { return JSON.parse(localStorage.getItem("setupData") || "{}"); } catch { return {}; }
};

export function Profile() {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState<string | null>(null);

  const profileRef      = useRef<HTMLDivElement>(null);
  const securityRef     = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const appearanceRef   = useRef<HTMLDivElement>(null);
  const companionRef    = useRef<HTMLDivElement>(null);
  const dataRef         = useRef<HTMLDivElement>(null);
  const changePasswordCardRef = useRef<HTMLDivElement>(null);
  const changePinCardRef      = useRef<HTMLDivElement>(null);
  const changePatternCardRef  = useRef<HTMLDivElement>(null);
  const backupCardRef         = useRef<HTMLDivElement>(null);
  const timetableCardRef      = useRef<HTMLDivElement>(null);

  const openSheet = (modalKey: string, ref?: React.RefObject<HTMLElement>) => {
    sounds.playClick();
    haptics.light();
    if (ref?.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setShowModal(modalKey), 380);
    } else {
      setShowModal(modalKey);
    }
  };

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [soundsEnabled, setSoundsEnabled] = useState(sounds.isEnabled());
  const [hapticsEnabled, setHapticsEnabled] = useState(storage.getSetting("hapticsEnabled", true));
  const [ttsEnabled, setTtsEnabled] = useState(tts.isEnabled());
  const [currentTheme, setCurrentTheme] = useState<ThemeMode>(themeSystem.getTheme());
  const [dynamicModeOn, setDynamicModeOn] = useState(() => isDynamicModeEnabled());
  const [faceEnabled, setFaceEnabled] = useState(faceAuth.isEnabled());
  const [showFaceScan, setShowFaceScan] = useState(false);
  const [fingerprintRegistered, setFingerprintRegistered] = useState(isWebAuthnRegistered());
  const [fingerprintLoading, setFingerprintLoading] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(isNotificationsEnabled());
  const [notifLoading, setNotifLoading] = useState(false);
  const [currentAnimMode, setCurrentAnimMode] = useState<AnimationMode>(animationMode.mode);
  const [autoLogout, setAutoLogout] = useState<LogoutTimeout>(getAutoLogoutTimeout());
  const [selectedCompanion, setSelectedCompanion] = useState<CompanionType>(companionManager.getCompanion());
  const [cursorType, setCursorType] = useCursorType();
  const [masterVolume, setMasterVolume] = useState<number>(() => Math.round(sounds.getMasterVolume() * 1000));

  useEffect(() => {
    const unsubscribe = themeSystem.subscribe((theme) => {
      setCurrentTheme(theme);
    });
    return unsubscribe;
  }, []);

  const handleThemeChange = (theme: ThemeMode) => {
    themeSystem.setTheme(theme);
    sounds.playClick();
    haptics.light();
    const themeLabels = { light: "Light Mode", dark: "Dark Mode", amoled: "AMOLED Mode" };
    toast.success(`${themeLabels[theme]} activated`);
  };

  const handleFaceAuthToggle = () => {
    if (faceEnabled) {
      faceAuth.disable();
      setFaceEnabled(false);
      toast.success("Face ID disabled");
      haptics.light();
      sounds.playClick();
    } else {
      setShowFaceScan(true);
      sounds.playClick();
      haptics.medium();
    }
  };

  const handleFaceRegistrationSuccess = () => {
    setShowFaceScan(false);
    setFaceEnabled(true);
    toast.success("Face ID registered successfully!");
    haptics.success();
  };

  const handleFaceScanCancel = () => {
    setShowFaceScan(false);
  };

  const handleFingerprintToggle = async () => {
    if (!isWebAuthnSupported() || !isHttps()) {
      toast.error(!isHttps() ? "Fingerprint requires HTTPS." : "Biometrics not supported on this device.");
      haptics.error();
      return;
    }
    if (fingerprintRegistered) {
      clearStoredCredential();
      setFingerprintRegistered(false);
      toast.success("Fingerprint removed.");
      haptics.light(); sounds.playClick();
      return;
    }
    setFingerprintLoading(true);
    haptics.medium();
    const user = (() => { try { return JSON.parse(localStorage.getItem("user") ?? "{}"); } catch { return {}; } })();
    const result = await registerWebAuthn(user.email ?? user.name ?? "attendx-user", user.name ?? user.email ?? "User");
    setFingerprintLoading(false);
    if (result.success) {
      setFingerprintRegistered(true);
      toast.success("Fingerprint registered!");
      haptics.success(); sounds.playSuccess();
    } else {
      toast.error(result.error ?? "Registration failed.");
      haptics.error(); sounds.playError();
    }
  };

  const handleNotifToggle = async () => {
    if (!isNotifBrowserSupported()) {
      toast.error("Your browser does not support push notifications.");
      return;
    }
    if (notifEnabled) {
      pushNotifications.disable();
      setNotifEnabled(false);
      toast.success("Push notifications disabled.");
      haptics.light();
      sounds.playClick();
      return;
    }
    const permState = getPermissionState();
    if (permState === "denied") {
      toast.error("Notifications are blocked. Please enable them in your browser settings.", { duration: 5000 });
      haptics.error();
      return;
    }
    setNotifLoading(true);
    haptics.medium();
    const result = await pushNotifications.enable();
    setNotifLoading(false);
    if (result.success) {
      setNotifEnabled(true);
      toast.success("Push notifications enabled! You'll receive attendance alerts.");
      haptics.success();
      sounds.playSuccess();
    } else {
      toast.error(result.error ?? "Failed to enable notifications.", { duration: 5000 });
      haptics.error();
      sounds.playError();
    }
  };

  const user = getUser();
  const setupData = getSetup();

  const doLogout = () => {
    loginHistory.endSession();
    activityLog.add("logout", "Logged out");
    localStorage.removeItem("session");
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const handleSoundsToggle = () => {
    const next = !soundsEnabled;
    setSoundsEnabled(next);
    sounds.setEnabled(next);
    if (next) sounds.playClick();
    toast.success(`Sounds ${next ? "enabled" : "disabled"}`);
  };

  const handleHapticsToggle = () => {
    const next = !hapticsEnabled;
    setHapticsEnabled(next);
    storage.setSetting("hapticsEnabled", next);
    if (next) haptics.light();
    toast.success(`Haptics ${next ? "enabled" : "disabled"}`);
  };

  const handleTTSToggle = () => {
    const next = !ttsEnabled;
    setTtsEnabled(next);
    tts.setEnabled(next);
    if (next) {
      haptics.light();
      tts.speak("Voice alerts enabled");
    }
    toast.success(`Voice Alerts ${next ? "enabled" : "disabled"}`);
  };

  const avatarLetter = user.name?.charAt(0)?.toUpperCase() || "C";
  const avatarPhoto = user.profilePhoto || null;

  // ── Sub-page routing (slide-in panels, no extra routes needed) ──────────────
  const [activePage, setActivePage] = useState<string | null>(null);
  const goTo = (page: string) => { sounds.playClick(); haptics.light(); setActivePage(page); };
  const goBack = () => { sounds.playClick(); haptics.light(); setActivePage(null); };

  // ── Shared modal layer (rendered on top of any active sub-page) ─────────────
  const modals = (
    <AnimatePresence>
      {showLogoutConfirm && <LogoutConfirmModal onConfirm={doLogout} onClose={() => setShowLogoutConfirm(false)} />}
      {showModal === "changePassword" && <ChangePasswordModal onClose={() => setShowModal(null)} />}
      {showModal === "changePIN" && <ChangePINModal onClose={() => setShowModal(null)} />}
      {showModal === "changePattern" && <PatternSetupModal onClose={() => setShowModal(null)} />}
      {showModal === "securityQuestion" && <SecurityQuestionModal onClose={() => setShowModal(null)} />}
      {showModal === "help" && <HelpCenterModal onClose={() => setShowModal(null)} />}
      {showModal === "editProfile" && <EditProfileModal onClose={() => setShowModal(null)} />}
      {showModal === "backup" && <BackupModal onClose={() => setShowModal(null)} />}
      {showModal === "restore" && <RestoreModal onClose={() => setShowModal(null)} />}
      {showModal === "endSemester" && <EndSemesterModal onClose={() => setShowModal(null)} />}
      {showModal === "editTimetable" && <EditTimetableModal onClose={() => setShowModal(null)} />}
      {showModal === "ttsSettings" && <TTSSettingsModal onClose={() => setShowModal(null)} />}
    </AnimatePresence>
  );

  const faceScanLayer = (
    <FaceScan
      mode="register"
      userId={user.id || "user"}
      userName={user.name || "User"}
      isOpen={showFaceScan}
      onSuccess={handleFaceRegistrationSuccess}
      onCancel={handleFaceScanCancel}
    />
  );

  // ── Hub page ────────────────────────────────────────────────────────────────
  const HUB_CARDS = [
    { page: "account",  emoji: "👤", icon: User,       title: "Account",       subtitle: "Profile • Email • College" },
    { page: "security", emoji: "🔐", icon: ShieldCheck,title: "Security",      subtitle: "Password • PIN • Biometrics" },
    { page: "appearance",emoji:"🎨", icon: Palette,    title: "Appearance",    subtitle: "Theme • Animations • Sound" },
    { page: "notifications",emoji:"🔔",icon: Bell,     title: "Notifications", subtitle: "Push • Alerts • Reminders" },
    { page: "ai",       emoji: "🤖", icon: Sparkles,   title: "AI Companion",  subtitle: "Assistant • Voice • Style" },
    { page: "data",     emoji: "💾", icon: Database,   title: "Data & Backup", subtitle: "Backup • Restore • Timetable" },
    { page: "storage",  emoji: "📦", icon: HardDrive,  title: "Storage",       subtitle: "Usage • Cache • Optimize" },
    { page: "about",    emoji: "ℹ️", icon: Info,       title: "About AttendX", subtitle: "Version • Developer • Social" },
  ];

  if (activePage) {
    return (
      <div className="min-h-screen overflow-x-hidden">
        <AnimatePresence mode="sync" initial={false}>
          {activePage === "account" && (
            <SubPageWrapper key="account" title="Account" onBack={goBack}>
              {/* Profile photo + info (read-only) */}
              <div className="flex flex-col items-center py-4 gap-3">
                <motion.div
                  className="relative cursor-pointer"
                  whileHover={{ scale: 1.06, filter: "drop-shadow(0 0 14px rgba(167,139,250,0.6))" }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => openSheet("editProfile")}
                >
                  {avatarPhoto ? (
                    <img src={avatarPhoto} alt="avatar" className="w-24 h-24 rounded-full object-cover ring-2 ring-white/20" />
                  ) : (
                    <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-4xl font-bold ring-2 ring-white/20">
                      {avatarLetter}
                    </div>
                  )}
                  <div className="absolute bottom-0 right-0 w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center shadow-lg">
                    <Camera size={14} className="text-white" />
                  </div>
                </motion.div>
                <div className="text-center">
                  <h2 className="text-xl font-bold text-white">{user.name || "Class Representative"}</h2>
                  <p className="text-white/50 text-sm">Class Representative</p>
                </div>
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => openSheet("editProfile")}
                  className="px-6 py-2.5 rounded-2xl font-semibold text-white text-sm flex items-center gap-2"
                  style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>
                  <Edit size={14} /> Edit Profile
                </motion.button>
              </div>
              {/* Details */}
              <div className="glass-strong rounded-2xl overflow-hidden">
                {[
                  { label: "Email",      value: user.email || "—" },
                  { label: "Phone",      value: user.phone || "—" },
                  { label: "College",    value: setupData.collegeName || "—" },
                  { label: "Department", value: [setupData.department, setupData.branch].filter(Boolean).join(" - ") || "—" },
                  { label: "Semester",   value: setupData.semester ? `Sem ${setupData.semester}${setupData.year ? ` • ${setupData.year} Year` : ""}${setupData.section ? ` • Sec ${setupData.section}` : ""}` : "—" },
                  { label: "Class",      value: setupData.className || "—" },
                  { label: "Tutor",      value: setupData.tutorName || "—" },
                ].map(({ label, value }, i, arr) => (
                  <div key={label} className={`flex justify-between items-center px-5 py-3.5 ${i < arr.length - 1 ? "border-b border-white/8" : ""}`}>
                    <span className="text-white/50 text-sm">{label}</span>
                    <span className="text-white font-medium text-sm text-right max-w-[55%] truncate">{value}</span>
                  </div>
                ))}
              </div>
            </SubPageWrapper>
          )}

          {activePage === "security" && (
            <SubPageWrapper key="security" title="Security" onBack={goBack}>
              <div ref={changePasswordCardRef}>
                <SettingCard icon={Lock} title="Change Password" description="Update your account password" onClick={() => openSheet("changePassword")} />
              </div>
              {(() => {
                try {
                  const u = JSON.parse(localStorage.getItem("user") ?? "{}");
                  const hasQ = !!u.securityQuestion;
                  return (
                    <SettingCard icon={ShieldCheck}
                      title={hasQ ? "Security Question" : "Set Security Question"}
                      description={hasQ ? `Active: ${u.securityQuestion.slice(0, 40)}…` : "Set a recovery question for Forgot Password"}
                      onClick={() => openSheet("securityQuestion")} />
                  );
                } catch { return null; }
              })()}
              <div ref={changePinCardRef}>
                <SettingCard icon={Smartphone}
                  title={localStorage.getItem("userPin") ? "Change PIN" : "Set PIN"}
                  description={localStorage.getItem("userPin") ? "Update your 4-digit login PIN" : "Create a 4-digit login PIN"}
                  onClick={() => openSheet("changePIN")} />
              </div>
              <div ref={changePatternCardRef}>
                <SettingCard icon={Lock}
                  title={patternAuth.has() ? "Change Pattern" : "Set Pattern Lock"}
                  description={patternAuth.has() ? "Update your login pattern" : "Add pattern lock for quick login"}
                  onClick={() => openSheet("changePattern")} />
              </div>
              {/* Face ID */}
              <div className="glass-strong rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AnimatedIcon icon={Scan} size={20} iconCls="text-white" anim="scan" />
                  <div>
                    <p className="text-white font-medium">Face ID</p>
                    <p className="text-white/50 text-xs">{faceEnabled ? "Registered — tap to disable" : "Register face for quick login"}</p>
                  </div>
                </div>
                <motion.button whileTap={{ scale: 0.95 }} onClick={handleFaceAuthToggle}
                  className={`w-14 h-8 rounded-full transition-colors duration-300 relative ${faceEnabled ? "bg-purple-500" : "bg-white/20"}`}>
                  <motion.div animate={{ x: faceEnabled ? 26 : 2 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md" />
                </motion.button>
              </div>
              {/* Fingerprint */}
              <div className="glass-strong rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AnimatedIcon icon={Fingerprint} size={20} iconCls={fingerprintRegistered ? "text-purple-400" : "text-white"} anim={fingerprintRegistered ? "pulse" : "breathe"} />
                  <div>
                    <p className="text-white font-medium">Fingerprint Login</p>
                    <p className="text-white/50 text-xs">
                      {!isWebAuthnSupported() || !isHttps() ? "Not supported on this browser/connection"
                        : fingerprintRegistered ? "Registered — tap to remove"
                        : "Register fingerprint for quick login"}
                    </p>
                  </div>
                </div>
                {isWebAuthnSupported() && isHttps() ? (
                  <motion.button whileTap={{ scale: 0.95 }} onClick={handleFingerprintToggle} disabled={fingerprintLoading}
                    className={`w-14 h-8 rounded-full transition-colors duration-300 relative disabled:opacity-50 ${fingerprintRegistered ? "bg-purple-500" : "bg-white/20"}`}>
                    {fingerprintLoading
                      ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                          className="absolute inset-0 m-auto w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                      : <motion.div animate={{ x: fingerprintRegistered ? 26 : 2 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md" />}
                  </motion.button>
                ) : <span className="text-white/30 text-xs">Unavailable</span>}
              </div>
              {/* Auto Logout */}
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  <AnimatedIcon icon={Timer} size={20} iconCls="text-white" anim="breathe" />
                  <div>
                    <p className="text-white font-medium">Auto Logout</p>
                    <p className="text-white/50 text-xs">Logout after inactivity</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([ { key: "5" as const, label: "5m" }, { key: "10" as const, label: "10m" }, { key: "15" as const, label: "15m" },
                      { key: "30" as const, label: "30m" }, { key: "60" as const, label: "1h" }, { key: "never" as const, label: "Never" } ]).map(({ key, label }) => (
                    <motion.button key={key} whileTap={{ scale: 0.95 }}
                      onClick={() => { setAutoLogoutTimeout(key); setAutoLogout(key); sounds.playClick(); haptics.light(); toast.success(`Auto logout: ${label}`); }}
                      className={`py-2.5 rounded-xl text-sm font-medium transition-all ${autoLogout === key ? "bg-white text-purple-600" : "glass text-white/70 hover:bg-white/10"}`}>
                      {label}
                    </motion.button>
                  ))}
                </div>
              </div>
              {/* Login History */}
              <LoginHistorySection />
            </SubPageWrapper>
          )}

          {activePage === "appearance" && (
            <SubPageWrapper key="appearance" title="Appearance" onBack={goBack}>
              {/* Theme */}
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  {currentTheme === "light" && <AnimatedIcon icon={Sun} size={20} iconCls="text-white" anim="pulse" />}
                  {currentTheme === "dark" && <AnimatedIcon icon={Moon} size={20} iconCls="text-white" anim="float" />}
                  {currentTheme === "amoled" && <AnimatedIcon icon={Zap} size={20} iconCls="text-white" anim="signal" />}
                  <div>
                    <p className="text-white font-medium">Theme Mode</p>
                    <p className="text-white/50 text-xs">
                      {currentTheme === "light" && "Bright purple gradient theme"}
                      {currentTheme === "dark" && "Deep purple gradient theme"}
                      {currentTheme === "amoled" && "Premium animated aurora background"}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { key: "light" as const,  Icon: Sun,  label: "Light",  anim: "pulse" as const,  active: "bg-gradient-to-br from-purple-500 to-pink-500" },
                    { key: "dark" as const,   Icon: Moon, label: "Dark",   anim: "float" as const,  active: "bg-gradient-to-br from-indigo-600 to-purple-600" },
                    { key: "amoled" as const, Icon: Zap,  label: "AMOLED", anim: "signal" as const, active: "bg-black ring-2 ring-purple-500" },
                  ]).map(({ key, Icon, label, anim, active }) => (
                    <motion.button key={key} whileTap={{ scale: 0.95 }} onClick={() => handleThemeChange(key)}
                      className={`p-3 rounded-xl text-center transition-all ${currentTheme === key ? `${active} text-white shadow-lg` : "glass text-white/70 hover:bg-white/10"}`}>
                      <AnimatedIcon icon={Icon} size={20} iconCls="mx-auto mb-1" anim={anim} />
                      <p className="text-xs font-medium">{label}</p>
                    </motion.button>
                  ))}
                </div>
                {currentTheme === "amoled" && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-white/60 text-xs leading-relaxed mt-3 pt-3 border-t border-white/10">
                    ✨ AMOLED mode features a continuously animated aurora background — optimized for OLED displays.
                  </motion.p>
                )}
              </div>

              {/* Dynamic Theme Overlay */}
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <AnimatedIcon icon={Clock} size={20} iconCls={dynamicModeOn ? "text-amber-400" : "text-white"} anim={dynamicModeOn ? "breathe" : "float"} />
                    <div>
                      <p className="text-white font-medium">Dynamic Theme</p>
                      <p className="text-white/50 text-xs">
                        {dynamicModeOn ? "Active — ambient effects follow time of day" : "Auto time-based ambient overlays"}
                      </p>
                    </div>
                  </div>
                  <motion.button whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      const next = !dynamicModeOn;
                      setDynamicModeOn(next);
                      setDynamicModeEnabled(next);
                      sounds.playClick(); haptics.light();
                      toast.success(next ? "Dynamic Theme enabled" : "Dynamic Theme disabled");
                    }}
                    className={`w-14 h-8 rounded-full transition-colors duration-300 relative ${dynamicModeOn ? "bg-amber-500" : "bg-white/20"}`}
                  >
                    <motion.div animate={{ x: dynamicModeOn ? 26 : 2 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md" />
                  </motion.button>
                </div>
                {dynamicModeOn && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-2 gap-1.5 mt-3 pt-3 border-t border-white/10">
                    {[
                      { emoji: "☀️", label: "Morning", time: "6–12" },
                      { emoji: "🌤", label: "Afternoon", time: "12–17" },
                      { emoji: "🌇", label: "Evening", time: "17–21" },
                      { emoji: "🌙", label: "Night", time: "21–6" },
                    ].map(p => (
                      <div key={p.label} className="flex items-center gap-2 px-2 py-1.5 bg-white/5 rounded-lg">
                        <span>{p.emoji}</span>
                        <div>
                          <p className="text-white/70 text-[10px] font-medium">{p.label}</p>
                          <p className="text-white/30 text-[9px]">{p.time}</p>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Animation Mode */}
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  <AnimatedIcon icon={Sparkles} size={20} iconCls="text-white" anim="pulse" />
                  <div>
                    <p className="text-white font-medium">Animation Mode</p>
                    <p className="text-white/50 text-xs">Control animation intensity</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([ { key: "off" as const, label: "Off", desc: "No animations" },
                      { key: "balanced" as const, label: "Balanced", desc: "Essential only" },
                      { key: "high" as const, label: "High", desc: "All effects" } ]).map(({ key, label, desc }) => (
                    <motion.button key={key} whileTap={{ scale: 0.95 }}
                      onClick={() => { animationMode.set(key); setCurrentAnimMode(key); sounds.playClick(); haptics.light(); toast.success(`Animation: ${label}`); }}
                      className={`p-3 rounded-xl text-center transition-all ${currentAnimMode === key ? "bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg" : "glass text-white/70 hover:bg-white/10"}`}>
                      <p className="text-xs font-semibold">{label}</p>
                      <p className="text-white/50 text-[10px] mt-0.5">{desc}</p>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Custom Cursor Style */}
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  <AnimatedIcon icon={MousePointer} size={20} iconCls="text-purple-400" anim="bounce" />
                  <div>
                    <p className="text-white font-medium">Custom Cursor Style</p>
                    <p className="text-white/50 text-xs">Choose desktop animated pointer style</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CURSOR_OPTIONS.map((opt) => {
                    const isSelected = cursorType === opt.id;
                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          setCursorType(opt.id);
                          sounds.playClick();
                          haptics.light();
                          toast.success(`Cursor style: ${opt.name}`);
                        }}
                        className={`p-3 rounded-xl text-left transition-all relative overflow-hidden flex items-start gap-3 ${
                          isSelected
                            ? "bg-gradient-to-r from-purple-600/30 to-pink-600/30 border-2 border-purple-400/80 shadow-lg shadow-purple-500/10"
                            : "glass border border-white/10 hover:bg-white/10 text-white/70"
                        }`}
                      >
                        <span className="text-2xl mt-0.5 shrink-0">{opt.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-xs font-semibold ${isSelected ? "text-white" : "text-white/90"}`}>
                              {opt.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-white/10 text-purple-300 shrink-0">
                              {opt.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-white/50 leading-snug mt-1 line-clamp-2">
                            {opt.desc}
                          </p>
                        </div>
                        {isSelected && (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-4 h-4 rounded-full bg-purple-400 flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={10} className="text-black" strokeWidth={3} />
                          </motion.div>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              {/* Toggles */}
              <ToggleCard icon={soundsEnabled ? Volume2 : VolumeX} title="Sound Effects" description="Enable or disable app sounds" enabled={soundsEnabled} onToggle={handleSoundsToggle} />

              {/* Elastic Volume Slider */}
              <div className="glass-strong rounded-2xl p-5 border border-white/10">
                <ElasticSlider
                  leftIcon={<VolumeX size={18} className="text-white/70" />}
                  rightIcon={<Volume2 size={18} className="text-white/70" />}
                  startingValue={500}
                  defaultValue={750}
                  maxValue={1000}
                  isStepped
                  stepSize={10}
                  value={masterVolume}
                  onChange={(val) => {
                    setMasterVolume(val);
                    sounds.setMasterVolume(val / 1000);
                  }}
                  label="Volume 🔊 "
                />
              </div>

              <ToggleCard icon={Vibrate} title="Haptic Feedback" description="Enable vibration feedback" enabled={hapticsEnabled} onToggle={handleHapticsToggle} />
              {/* Voice */}
              <div className="glass-strong rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {ttsEnabled
                      ? <AnimatedIcon icon={Volume2} size={20} iconCls="text-white" anim="signal" />
                      : <AnimatedIcon icon={VolumeX} size={20} iconCls="text-white" anim="breathe" />}
                    <div>
                      <p className="text-white font-medium">Voice Alerts</p>
                      <p className="text-white/50 text-xs">Enable text-to-speech announcements</p>
                    </div>
                  </div>
                  <motion.button whileTap={{ scale: 0.95 }} onClick={handleTTSToggle}
                    className={`w-14 h-8 rounded-full transition-colors duration-300 relative ${ttsEnabled ? "bg-green-500" : "bg-white/20"}`}>
                    <motion.div animate={{ x: ttsEnabled ? 26 : 2 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md" />
                  </motion.button>
                </div>
                {ttsEnabled && (
                  <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    whileTap={{ scale: 0.98 }} onClick={() => openSheet("ttsSettings")}
                    className="w-full mt-3 py-2 glass rounded-xl text-white/70 text-sm hover:bg-white/10 transition-all">
                    Configure Voice Settings
                  </motion.button>
                )}
              </div>
              {/* Shake Gestures */}
              <ShakeGesturesSection />
            </SubPageWrapper>
          )}

          {activePage === "notifications" && (
            <SubPageWrapper key="notifications" title="Notifications" onBack={goBack}>
              <div className="glass-strong rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <motion.div animate={notifEnabled ? { rotate: [0, -15, 15, -10, 10, -5, 5, 0] } : { rotate: 0 }}
                    transition={{ duration: 0.6, repeat: notifEnabled ? Infinity : 0, repeatDelay: 4 }}>
                    {notifEnabled
                      ? <motion.div animate={{ filter: ["drop-shadow(0 0 0px #a78bfa)","drop-shadow(0 0 8px #a78bfa)","drop-shadow(0 0 0px #a78bfa)"] }} transition={{ duration: 2, repeat: Infinity }}>
                          <Bell size={20} className="text-purple-400" />
                        </motion.div>
                      : <BellOff size={20} className="text-white/40" />}
                  </motion.div>
                  <div>
                    <p className="text-white font-medium">Push Notifications</p>
                    <p className="text-white/50 text-xs">
                      {!isNotifBrowserSupported() ? "Not supported by this browser"
                        : getPermissionState() === "denied" ? "Blocked — allow in browser settings"
                        : notifEnabled ? "Enabled — receiving attendance alerts"
                        : "Enable attendance & class alerts"}
                    </p>
                  </div>
                </div>
                {isNotifBrowserSupported() && getPermissionState() !== "denied" ? (
                  <motion.button whileTap={{ scale: 0.95 }} onClick={handleNotifToggle} disabled={notifLoading}
                    className={`w-14 h-8 rounded-full transition-colors duration-300 relative disabled:opacity-50 ${notifEnabled ? "bg-purple-500" : "bg-white/20"}`}>
                    {notifLoading
                      ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                          className="absolute inset-0 m-auto w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                      : <motion.div animate={{ x: notifEnabled ? 26 : 2 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md" />}
                  </motion.button>
                ) : <span className="text-white/30 text-xs">{getPermissionState() === "denied" ? "Blocked" : "Unavailable"}</span>}
              </div>
              <div className="glass rounded-2xl p-4 border border-white/8">
                <p className="text-white/40 text-xs leading-relaxed">
                  Attendance alerts, class reminders, and low attendance warnings will be delivered as push notifications when enabled.
                </p>
              </div>
            </SubPageWrapper>
          )}

          {activePage === "ai" && (
            <SubPageWrapper key="ai" title="AI Companion" onBack={goBack}>
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  <AnimatedIcon icon={User} size={20} iconCls="text-white" anim="breathe" />
                  <div>
                    <p className="text-white font-medium">AI Assistant Style</p>
                    <p className="text-white/50 text-xs">Choose your AI companion</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { key: "male" as const,    label: "Alex",   icon: "👨‍💼", desc: "Male Assistant" },
                    { key: "female" as const,  label: "Aria",   icon: "👩‍💼", desc: "Female Assistant" },
                    { key: "robot" as const,   label: "Cypher", icon: "🤖", desc: "Robot Assistant" },
                    { key: "minimal" as const, label: "Dot",    icon: "⚫", desc: "Minimal Orb" },
                    { key: "none" as const,    label: "None",   icon: "➖", desc: "No Assistant" },
                  ] as const).map(({ key, label, icon, desc }) => (
                    <motion.button key={key} whileTap={{ scale: 0.95 }}
                      onClick={() => { companionManager.setCompanion(key); setSelectedCompanion(key); sounds.playClick(); haptics.light(); toast.success(`AI Companion: ${label}`); }}
                      className={`p-3 rounded-xl text-center transition-all ${selectedCompanion === key ? "bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg" : "glass text-white/70 hover:bg-white/10"}`}>
                      <div className="text-2xl mb-1">{icon}</div>
                      <p className="text-xs font-semibold">{label}</p>
                      <p className="text-white/40 text-[10px] mt-0.5">{desc}</p>
                    </motion.button>
                  ))}
                </div>
              </div>
            </SubPageWrapper>
          )}

          {activePage === "data" && (
            <SubPageWrapper key="data" title="Data & Backup" onBack={goBack}>
              <div ref={timetableCardRef}>
                <SettingCard icon={Calendar} title="Edit Timetable" description="Modify your class schedule" onClick={() => openSheet("editTimetable")} />
              </div>
              <div ref={backupCardRef}>
                <SettingCard icon={Download} title="Backup Data" description="Create an encrypted .atbx backup" onClick={() => openSheet("backup")} />
              </div>
              <SettingCard icon={Upload} title="Restore Backup" description="Restore from a previous .atbx file" onClick={() => openSheet("restore")} />
              <BackupReminderSection />
              <BackupHistorySection />
              <SettingCard icon={Archive} title="End Semester" description="Archive current semester data" onClick={() => openSheet("endSemester")} danger />
            </SubPageWrapper>
          )}

          {activePage === "storage" && (
            <SubPageWrapper key="storage" title="Storage" onBack={goBack}>
              <div className="glass-strong rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <HardDrive size={18} className="text-white/70" />
                  <p className="text-white font-medium">Storage Usage</p>
                </div>
                <StorageUsage />
              </div>
            </SubPageWrapper>
          )}

          {activePage === "about" && (
            <SubPageWrapper key="about" title="About AttendX" onBack={goBack}>
              <CreatorCard animMode={currentAnimMode} />
              <AppShareButton />
              <SettingCard icon={Layers} title="Navigation System Specs" description="5-frame responsive sidebar & bottom bar architecture" onClick={() => { sounds.playClick(); haptics.light(); navigate("/app/navigation"); }} />
              <SettingCard icon={HelpCircle} title="Help Center" description="Shortcuts, FAQs, and feature guide" onClick={() => openSheet("help")} />
            </SubPageWrapper>
          )}
        </AnimatePresence>
        {modals}
        {faceScanLayer}
      </div>
    );
  }

  // ── Main hub ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-4 space-y-5 pb-24 overflow-x-hidden">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <h1 className="text-2xl font-bold text-white mb-0.5">Profile</h1>
        <p className="text-white/50 text-sm">Your account & settings hub</p>
      </motion.div>

      {/* Compact profile card */}
      <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.05 }}
        className="glass-strong rounded-2xl p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <motion.div className="relative cursor-pointer flex-shrink-0"
            whileHover={{ scale: 1.06, filter: "drop-shadow(0 0 12px rgba(167,139,250,0.55))" }}
            whileTap={{ scale: 0.95 }}
            onClick={() => goTo("account")}>
            {avatarPhoto ? (
              <img src={avatarPhoto} alt="avatar" className="w-16 h-16 rounded-full object-cover ring-2 ring-white/20" />
            ) : (
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-2xl font-bold ring-2 ring-white/20">
                {avatarLetter}
              </div>
            )}
          </motion.div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-white truncate">{user.name || "Class Representative"}</h2>
            <p className="text-white/45 text-xs">Class Representative</p>
            {user.email && <p className="text-white/40 text-xs mt-0.5 truncate">{user.email}</p>}
          </div>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => goTo("account")}
            className="flex-shrink-0 px-3 py-1.5 glass rounded-xl text-white/70 text-xs font-medium flex items-center gap-1.5 border border-white/15 hover:bg-white/10 transition-all">
            <Edit size={12} /> Edit
          </motion.button>
        </div>

        {/* Academic summary row */}
        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs relative z-10">
          {[
            { label: "College",    value: setupData.collegeName },
            { label: "Department", value: setupData.department },
            { label: "Semester",   value: setupData.semester ? `Sem ${setupData.semester}` : "" },
            { label: "Tutor",      value: setupData.tutorName },
          ].filter(r => r.value).map(({ label, value }) => (
            <div key={label} className="flex gap-1.5 items-baseline min-w-0">
              <span className="text-white/40 shrink-0">{label}:</span>
              <span className="text-white/80 font-medium truncate">{value}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Hub nav cards */}
      <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }} className="space-y-2">
        {HUB_CARDS.map(({ page, emoji, title, subtitle }, i) => (
          <motion.button key={page}
            initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.05 + i * 0.03 }}
            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
            onClick={() => goTo(page)}
            className="w-full glass-strong rounded-2xl px-4 py-3.5 flex items-center gap-4 text-left hover:bg-white/8 transition-all">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
              style={{ background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.2)" }}>
              {emoji}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm">{title}</p>
              <p className="text-white/40 text-xs mt-0.5 truncate">{subtitle}</p>
            </div>
            <ChevronRight size={16} className="text-white/25 shrink-0" />
          </motion.button>
        ))}
      </motion.div>

      {/* Logout */}
      <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={() => { setShowLogoutConfirm(true); sounds.playClick(); haptics.medium(); }}
          className="w-full glass-strong rounded-2xl p-4 flex items-center justify-center gap-3 text-red-400 hover:bg-red-500/10 transition-all border border-red-500/20">
          <AnimatedIcon icon={LogOut} size={20} anim="bounce" />
          <span className="font-semibold">Logout</span>
        </motion.button>
      </motion.div>

      {modals}
      {faceScanLayer}
    </div>
  );
}

// ── Sub-page wrapper (slides in from right) ───────────────────────────────────
function SubPageWrapper({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 38, mass: 0.9 }}
      className="min-h-screen"
      style={{ willChange: "transform" }}
    >
      {/* Back header */}
      <div className="sticky top-0 z-20 px-4 pt-4 pb-3"
        style={{ background: "rgba(0,0,0,0.15)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-3">
          <motion.button whileTap={{ scale: 0.9 }} onClick={onBack}
            className="w-9 h-9 glass rounded-xl flex items-center justify-center border border-white/15 hover:bg-white/10 transition-all">
            <ChevronRight size={18} className="text-white rotate-180" />
          </motion.button>
          <h1 className="text-xl font-bold text-white">{title}</h1>
        </div>
      </div>
      <div className="p-4 pt-2 pb-24 space-y-3">
        {children}
      </div>
    </motion.div>
  );
}

// ─── Shared sub-components ───────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <motion.h3
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      className="text-sm font-semibold text-white/50 uppercase tracking-widest px-1"
    >
      {children}
    </motion.h3>
  );
}

// ─── Security Question Modal ──────────────────────────────────────────────────

const SECURITY_QUESTIONS_PROFILE = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your primary school?",
  "What is your oldest sibling's middle name?",
  "What was your childhood nickname?",
  "What street did you grow up on?",
];

function simpleHashProfile(s: string): string {
  const lower = s.toLowerCase().trim();
  let h = 0;
  for (let i = 0; i < lower.length; i++) {
    h = (Math.imul(31, h) + lower.charCodeAt(i)) | 0;
  }
  return h.toString(36);
}

function SecurityQuestionModal({ onClose }: { onClose: () => void }) {
  const getUser = () => { try { return JSON.parse(localStorage.getItem("user") ?? "{}"); } catch { return {}; } };
  const user = getUser();

  const [mode, setMode]       = useState<"view" | "edit" | "remove">(user.securityQuestion ? "view" : "edit");
  const [question, setQ]      = useState(user.securityQuestion ?? "");
  const [answer, setAnswer]   = useState("");
  const [verifyAns, setVAns]  = useState("");
  const [error, setError]     = useState("");
  const [done, setDone]       = useState(false);

  const hasExisting = !!getUser().securityQuestion;

  const handleSave = () => {
    if (!question) { setError("Please select a question."); return; }
    if (!answer.trim() || answer.trim().length < 2) { setError("Please enter an answer (min 2 chars)."); return; }
    const updated = { ...getUser(), securityQuestion: question, securityAnswerHash: simpleHashProfile(answer) };
    localStorage.setItem("user", JSON.stringify(updated));
    sounds.playSuccess(); haptics.success();
    setDone(true);
    setTimeout(onClose, 1500);
  };

  const handleRemove = () => {
    if (hasExisting && verifyAns) {
      const u = getUser();
      if (simpleHashProfile(verifyAns) !== u.securityAnswerHash) {
        setError("Incorrect answer. Cannot remove."); return;
      }
    }
    const updated = { ...getUser() };
    delete updated.securityQuestion;
    delete updated.securityAnswerHash;
    localStorage.setItem("user", JSON.stringify(updated));
    sounds.playSuccess(); haptics.success();
    toast.success("Security question removed.");
    onClose();
  };

  return (
    <BottomSheet isOpen onClose={onClose} title="Security Question" size="md" zIndex={250}>
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
            className="text-center py-8 space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>
              <CheckCircle size={28} className="text-white" />
            </div>
            <p className="text-white font-bold text-lg">Saved!</p>
            <p className="text-white/50 text-sm">Your security question has been updated.</p>
          </motion.div>
        ) : mode === "view" ? (
          <motion.div key="view" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <div className="glass rounded-2xl p-4 space-y-2">
              <p className="text-white/50 text-xs font-semibold uppercase tracking-widest">Current Question</p>
              <p className="text-white text-sm leading-relaxed">{user.securityQuestion}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setMode("edit")}
                className="py-3 rounded-2xl font-semibold text-white text-sm"
                style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>
                Change
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setMode("remove")}
                className="py-3 rounded-2xl font-semibold text-sm border border-red-500/40 text-red-400">
                Remove
              </motion.button>
            </div>
          </motion.div>
        ) : mode === "remove" ? (
          <motion.div key="remove" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <div className="flex items-center gap-3 p-4 rounded-2xl"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)" }}>
              <AlertTriangle size={18} className="text-red-400 flex-shrink-0" />
              <p className="text-sm text-white/70">Verify your current answer to remove the security question.</p>
            </div>
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Your Current Answer</label>
              <input value={verifyAns} onChange={e => { setVAns(e.target.value); setError(""); }}
                placeholder="Enter your answer to confirm"
                className="w-full px-4 py-3 rounded-xl glass text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-red-400/40" />
            </div>
            {error && <p className="text-red-400 text-xs flex items-center gap-1.5"><AlertTriangle size={12} />{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => { setMode("view"); setError(""); }}
                className="py-3 rounded-2xl font-semibold text-white/60 text-sm glass">Cancel</motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleRemove}
                className="py-3 rounded-2xl font-semibold text-sm text-white border border-red-500/40"
                style={{ background: "rgba(239,68,68,0.15)" }}>Remove</motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="edit" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            {hasExisting && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
                style={{ background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.2)" }}>
                <Key size={12} className="text-purple-400 flex-shrink-0" />
                <span className="text-white/60">Changing your security question will replace the existing one.</span>
              </div>
            )}
            <div>
              <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Security Question</label>
              <select value={question} onChange={e => { setQ(e.target.value); setError(""); }}
                className="w-full px-4 py-3 rounded-xl glass text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/40 appearance-none"
                style={{ color: question ? "white" : "rgba(255,255,255,0.35)" }}>
                <option value="" style={{ background: "#1a0a2e", color: "rgba(255,255,255,0.4)" }}>Choose a question…</option>
                {SECURITY_QUESTIONS_PROFILE.map(q => (
                  <option key={q} value={q} style={{ background: "#1a0a2e", color: "white" }}>{q}</option>
                ))}
              </select>
            </div>
            {question && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Your Answer</label>
                <input value={answer} onChange={e => { setAnswer(e.target.value); setError(""); }}
                  placeholder="Enter your answer (case-insensitive)"
                  className="w-full px-4 py-3 rounded-xl glass text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/40" />
              </motion.div>
            )}
            {error && <p className="text-red-400 text-xs flex items-center gap-1.5"><AlertTriangle size={12} />{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              {hasExisting && (
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => { setMode("view"); setError(""); }}
                  className="py-3 rounded-2xl font-semibold text-white/60 text-sm glass">Cancel</motion.button>
              )}
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleSave}
                disabled={!question || !answer.trim()}
                className="py-3 rounded-2xl font-semibold text-white text-sm disabled:opacity-50"
                style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", gridColumn: hasExisting ? undefined : "1 / -1" }}>
                Save Question
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </BottomSheet>
  );
}

function SettingCard({ icon: Icon, title, description, onClick, danger = false }: any) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15px" }}
      whileTap={{ scale: 0.97 }}
      whileHover={danger ? { boxShadow: "0 0 20px rgba(239,68,68,0.35)" } : {}}
      onClick={() => { onClick(); sounds.playClick(); haptics.light(); }}
      className={`w-full glass-strong rounded-2xl p-4 flex items-center gap-3 text-left hover:bg-white/10 transition-all ${danger ? "border border-red-500/30" : ""}`}
    >
      <Icon className={danger ? "text-red-400" : "text-white"} size={20} />
      <div className="flex-1">
        <p className={`font-medium ${danger ? "text-red-400" : "text-white"}`}>{title}</p>
        <p className="text-white/50 text-xs">{description}</p>
      </div>
    </motion.button>
  );
}

function ToggleCard({ icon: Icon, title, description, enabled, onToggle }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15px" }}
      className="glass-strong rounded-2xl p-4 flex items-center justify-between"
    >
      <div className="flex items-center gap-3">
        <Icon className="text-white" size={20} />
        <div>
          <p className="text-white font-medium">{title}</p>
          <p className="text-white/50 text-xs">{description}</p>
        </div>
      </div>
      <PremiumToggle checked={!!enabled} onChange={onToggle} size="md" />
    </motion.div>
  );
}

function ModalWrapper({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <BottomSheet isOpen onClose={onClose} title={title} size="lg" zIndex={220}>
      <div className="mb-2">{children}</div>
    </BottomSheet>
  );
}

// ─── Logout Confirmation Modal ───────────────────────────────────────────────

function LogoutConfirmModal({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <BottomSheet isOpen onClose={onClose} title="Log Out?" size="sm" hideClose zIndex={230}>
      <div className="relative text-center py-4">
        <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-transparent to-orange-500/10 pointer-events-none rounded-3xl" />
        <div className="relative z-10">
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.1, type: "spring", damping: 14, stiffness: 200 }}
            className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40"
          >
            <motion.div animate={{ x: [0, 3, 0, -3, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}>
              <AnimatedIcon icon={LogOut} size={36} iconCls="text-white" anim="shake" />
            </motion.div>
          </motion.div>
          <p className="text-white/60 text-sm mb-8 leading-relaxed">Are you sure you want to log out?</p>
          <div className="grid grid-cols-2 gap-3">
            <motion.button whileTap={{ scale: 0.96 }} onClick={() => { haptics.light(); onClose(); }}
              className="py-4 glass hover:bg-white/15 text-white rounded-2xl font-semibold transition-all border border-white/20">
              Cancel
            </motion.button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
              onClick={() => { haptics.medium(); sounds.playClick(); onConfirm(); }}
              className="py-4 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-2xl font-semibold shadow-lg shadow-red-500/40">
              Log Out
            </motion.button>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

// ─── ProfileFormField ────────────────────────────────────────────────────────

function ProfileFormField({
  label, field, placeholder, type = "text", required = false,
  formData, onUpdate, errors,
}: {
  label: string; field: string; placeholder: string; type?: string; required?: boolean;
  formData: Record<string, string>; onUpdate: (k: string, v: string) => void;
  errors: Record<string, string>;
}) {
  return (
    <div>
      <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest">
        {label}{required && <span className="text-red-400 ml-1">*</span>}
      </label>
      <input
        type={type}
        value={formData[field] || ""}
        onChange={(e) => onUpdate(field, e.target.value)}
        className={`w-full px-4 py-3 rounded-xl glass text-white placeholder-white/30 focus:outline-none focus:ring-2 transition-all text-sm ${
          errors[field] ? "ring-2 ring-red-500/60" : "focus:ring-purple-400/60"
        }`}
        placeholder={placeholder}
      />
      {errors[field] && (
        <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
          <AlertTriangle size={10} /> {errors[field]}
        </p>
      )}
    </div>
  );
}

// ─── Edit Profile Modal ──────────────────────────────────────────────────────

function EditProfileModal({ onClose }: { onClose: () => void }) {
  const user = getUser();
  const setup = getSetup();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profilePhoto, setProfilePhoto] = useState<string>(user.profilePhoto || "");
  const [formData, setFormData] = useState<Record<string, string>>({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    collegeName: setup.collegeName || "",
    department: setup.department || "",
    branch: setup.branch || "",
    semester: setup.semester || "",
    year: setup.year || "",
    section: setup.section || "",
    className: setup.className || "",
    academicYear: setup.academicYear || "",
    tutorName: setup.tutorName || "",
    tutorPhone: setup.tutorPhone || "",
    tutorEmail: setup.tutorEmail || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeSection, setActiveSection] = useState<"personal" | "academic" | "tutor">("personal");

  const update = (key: string, val: string) => {
    setFormData(prev => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors(prev => { const e = { ...prev }; delete e[key]; return e; });
  };

  // ✅ FIXED — Compress image before saving to prevent localStorage overflow
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photo must be under 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) { height = Math.round(height * MAX_SIZE / width); width = MAX_SIZE; }
        } else {
          if (height > MAX_SIZE) { width = Math.round(width * MAX_SIZE / height); height = MAX_SIZE; }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL("image/jpeg", 0.6);
        setProfilePhoto(compressed);

        // Immediately persist only the photo — merge into current user object
        try {
          const current = getUser();
          localStorage.setItem("user", JSON.stringify({ ...current, profilePhoto: compressed }));
        } catch {
          // Storage full — skip immediate save; the full save on submit will handle it
        }

        const kb = Math.round(compressed.length / 1024);
        toast.success(`Photo compressed to ~${kb}KB ✅`);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!formData.name.trim()) e.name = "Name is required";
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) e.email = "Invalid email";
    if (formData.phone && !/^\+?[\d\s\-]{7,15}$/.test(formData.phone)) e.phone = "Invalid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ✅ FIXED — Safe save with fallback if storage is full
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) { haptics.error(); sounds.playError(); return; }

    // Always read fresh from localStorage at submit time to prevent stale-capture overwrite
    const freshUser  = getUser();
    const freshSetup = getSetup();
    const updatedUser = { ...freshUser, name: formData.name, email: formData.email, phone: formData.phone, profilePhoto };
    const updatedSetup = { ...freshSetup, ...formData };

    try {
      localStorage.setItem("user", JSON.stringify(updatedUser));
      localStorage.setItem("setupData", JSON.stringify(updatedSetup));
      window.dispatchEvent(new CustomEvent("attendx-user-updated"));
      toast.success("Profile updated!");
      haptics.success();
      sounds.playSuccess();
      onClose(); // closes modal; parent re-reads from localStorage on next render
    } catch (err) {
      // Storage full — save without photo to protect other data
      toast.error("Storage full! Saving without photo. Try a smaller image.");
      haptics.error();
      const userWithoutPhoto = { ...freshUser, name: formData.name, email: formData.email, phone: formData.phone, profilePhoto: "" };
      try {
        localStorage.setItem("user", JSON.stringify(userWithoutPhoto));
        localStorage.setItem("setupData", JSON.stringify(updatedSetup));
        window.dispatchEvent(new CustomEvent("attendx-user-updated"));
        toast.success("Profile saved (without photo).");
        haptics.success();
        onClose();
              } catch {
        toast.error("Could not save. Please clear some app data first.");
        haptics.error();
      }
    }
  };

  const tabs = [
    { key: "personal" as const, label: "Personal", icon: User },
    { key: "academic" as const, label: "Academic", icon: GraduationCap },
    { key: "tutor" as const, label: "Tutor", icon: BookOpen },
  ];

  const fieldProps = { formData, onUpdate: update, errors };

  return (
    <ModalWrapper onClose={onClose} title="Edit Profile">
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col items-center mb-6">
          <div className="relative">
            {profilePhoto ? (
              <img src={profilePhoto} alt="avatar" className="w-24 h-24 rounded-full object-cover ring-2 ring-purple-400/50" />
            ) : (
              <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-4xl font-bold ring-2 ring-purple-400/50">
                {formData.name?.charAt(0)?.toUpperCase() || "C"}
              </div>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center shadow-lg hover:bg-purple-500 transition-colors"
            >
              <AnimatedIcon icon={Camera} size={14} iconCls="text-white" anim="breathe" />
            </motion.button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          <p className="text-white/40 text-xs mt-2">Tap camera to change photo (auto-compressed)</p>
        </div>

        <div className="grid grid-cols-3 gap-1 glass rounded-xl p-1 mb-6">
          {tabs.map(tab => (
            <motion.button key={tab.key} type="button" whileTap={{ scale: 0.97 }} onClick={() => setActiveSection(tab.key)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeSection === tab.key ? "bg-purple-600 text-white shadow-md" : "text-white/50 hover:text-white/80"
              }`}>
              <tab.icon size={13} />
              {tab.label}
            </motion.button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeSection === "personal" && (
            <motion.div key="personal" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-4">
              <ProfileFormField label="Full Name" field="name" placeholder="Enter your name" required {...fieldProps} />
              <ProfileFormField label="Email Address" field="email" placeholder="you@example.com" type="email" {...fieldProps} />
              <ProfileFormField label="Phone Number" field="phone" placeholder="+91 98765 43210" type="tel" {...fieldProps} />
            </motion.div>
          )}
          {activeSection === "academic" && (
            <motion.div key="academic" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-4">
              <ProfileFormField label="College Name" field="collegeName" placeholder="e.g. MIT College of Engineering" {...fieldProps} />
              <div className="grid grid-cols-2 gap-3">
                <ProfileFormField label="Department" field="department" placeholder="e.g. CSE" {...fieldProps} />
                <ProfileFormField label="Branch" field="branch" placeholder="e.g. Computer Science" {...fieldProps} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <ProfileFormField label="Semester" field="semester" placeholder="5" {...fieldProps} />
                <ProfileFormField label="Year" field="year" placeholder="3rd" {...fieldProps} />
                <ProfileFormField label="Section" field="section" placeholder="A" {...fieldProps} />
              </div>
              <ProfileFormField label="Class Name" field="className" placeholder="e.g. CSE-A 2022-26" {...fieldProps} />
              <ProfileFormField label="Academic Year" field="academicYear" placeholder="e.g. 2024-2025" {...fieldProps} />
            </motion.div>
          )}
          {activeSection === "tutor" && (
            <motion.div key="tutor" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-4">
              <ProfileFormField label="Tutor Name" field="tutorName" placeholder="e.g. Dr. Priya Sharma" {...fieldProps} />
              <ProfileFormField label="Tutor Phone" field="tutorPhone" placeholder="+91 98765 43210" type="tel" {...fieldProps} />
              <ProfileFormField label="Tutor Email" field="tutorEmail" placeholder="tutor@college.edu" type="email" {...fieldProps} />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit"
          className="w-full mt-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/30">
          Save Changes
        </motion.button>
      </form>
    </ModalWrapper>
  );
}

// ─── Password helpers ────────────────────────────────────────────────────────

function pwStrength(pw: string): { label: string; color: string; pct: number } {
  if (!pw) return { label: "", color: "", pct: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: "Very Weak", color: "bg-red-600", pct: 20 };
  if (score === 2) return { label: "Weak", color: "bg-red-400", pct: 40 };
  if (score === 3) return { label: "Fair", color: "bg-yellow-400", pct: 60 };
  if (score === 4) return { label: "Good", color: "bg-blue-400", pct: 80 };
  return { label: "Strong", color: "bg-green-400", pct: 100 };
}

const PW_MAX = 16;

interface PwFieldProps {
  label: string; value: string; onChange: (v: string) => void;
  show: boolean; onToggleShow: () => void; placeholder?: string; required?: boolean;
  showCounter?: boolean;
}

function PwField({ label, value, onChange, show, onToggleShow, placeholder = "••••••••", showCounter = true }: PwFieldProps) {
  const atLimit = value.length >= PW_MAX;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-white/70 text-xs uppercase tracking-wide">{label}</label>
        {showCounter && value.length > 0 && (
          <span className={`text-xs font-mono tabular-nums ${atLimit ? "text-red-400" : "text-white/35"}`}>
            {value.length} / {PW_MAX}
          </span>
        )}
      </div>
      <div className="relative">
        <input type={show ? "text" : "password"} value={value}
          onChange={(e) => onChange(e.target.value.slice(0, PW_MAX))} required
          maxLength={PW_MAX}
          className="w-full px-4 py-3 pr-11 rounded-xl glass text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400/60"
          placeholder={placeholder} />
        <button type="button" onClick={onToggleShow} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white">
          <AnimatedIcon icon={show ? EyeOff : Eye} size={18} anim="breathe" />
        </button>
      </div>
      {atLimit && (
        <p className="text-white/40 text-xs mt-1">Maximum password length is 16 characters.</p>
      )}
    </div>
  );
}

// ─── Change Password Modal ───────────────────────────────────────────────────

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const strength = pwStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = getUser();
    if (currentPassword !== user.password) { toast.error("Current password is incorrect"); haptics.error(); sounds.playError(); return; }
    if (newPassword !== confirmPassword) { toast.error("New passwords do not match"); haptics.error(); sounds.playError(); return; }
    if (newPassword.length < 8) { toast.error("Password must be at least 8 characters"); haptics.error(); sounds.playError(); return; }
    if (newPassword === currentPassword) { toast.error("New password must differ from current"); haptics.error(); sounds.playError(); return; }
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    localStorage.setItem("user", JSON.stringify({ ...user, password: newPassword }));
    haptics.success(); sounds.playSuccess();
    setIsLoading(false);
    setSuccess(true);
    setTimeout(onClose, 1800);
  };

  if (success) {
    return (
      <ModalWrapper onClose={onClose} title="Change Password">
        <div className="py-8 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 300 }}
            className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-500/40">
            <CheckCircle size={40} className="text-white" />
          </motion.div>
          <p className="text-white font-bold text-xl">Password Changed!</p>
        </div>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper onClose={onClose} title="Change Password">
      <form onSubmit={handleSubmit} className="space-y-4">
        <PwField label="Current Password" value={currentPassword} onChange={setCurrentPassword} show={showCurrent} onToggleShow={() => setShowCurrent(p => !p)} />
        <div>
          <PwField label="New Password" value={newPassword} onChange={setNewPassword} show={showNew} onToggleShow={() => setShowNew(p => !p)} />
          {newPassword && (
            <div className="mt-2">
              <div className="flex justify-between mb-1">
                <span className="text-white/50 text-xs">Strength</span>
                <span className={`text-xs font-semibold ${strength.pct >= 80 ? "text-green-400" : strength.pct >= 60 ? "text-blue-400" : strength.pct >= 40 ? "text-yellow-400" : "text-red-400"}`}>{strength.label}</span>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div animate={{ width: `${strength.pct}%` }} className={`h-full rounded-full ${strength.color}`} />
              </div>
            </div>
          )}
        </div>
        <PwField label="Confirm New Password" value={confirmPassword} onChange={setConfirmPassword} show={showConfirm} onToggleShow={() => setShowConfirm(p => !p)} />
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={isLoading}
          className="w-full py-4 bg-white text-purple-600 rounded-xl font-semibold disabled:opacity-70">
          {isLoading ? <LoadingSpinner size="sm" className="text-purple-600" /> : "Change Password"}
        </motion.button>
      </form>
    </ModalWrapper>
  );
}

// ─── PIN helpers ─────────────────────────────────────────────────────────────

const WEAK_PINS = new Set([
  "0000","1111","2222","3333","4444","5555","6666","7777","8888","9999",
  "1234","4321","0123","9876","1122","1212","2121","1221","2211",
  "1010","0101","1100","0011","1230","2345","3456","4567","5678","6789",
]);

function pinStrength(pin: string): { label: string; color: string } {
  if (pin.length < 4) return { label: "", color: "" };
  if (WEAK_PINS.has(pin)) return { label: "Weak — too common", color: "text-red-400" };
  const unique = new Set(pin.split("")).size;
  if (unique === 1) return { label: "Weak", color: "text-red-400" };
  if (unique === 2) return { label: "Okay", color: "text-yellow-400" };
  if (unique === 3) return { label: "Good", color: "text-blue-400" };
  return { label: "Strong", color: "text-green-400" };
}

// ─── Help Center Modal ───────────────────────────────────────────────────────

const SHORTCUTS = [
  { key: "H", desc: "Go to Home" },
  { key: "M", desc: "Mark Attendance" },
  { key: "T", desc: "Timetable" },
  { key: "S", desc: "Students" },
  { key: "F", desc: "Faculty" },
  { key: "P", desc: "Profile" },
  { key: "Esc", desc: "Close modal" },
];

const FAQS = [
  { q: "How do I mark attendance?", a: "Go to the Mark page and tap each student's attendance status. Tap Save to lock it." },
  { q: "Can I use Pattern Lock to log in?", a: "Yes! Set up a pattern in Profile → Security, then it appears as a login option." },
  { q: "How do I add a faculty member?", a: "Tap the Faculty tab in the nav bar, then the + button. Faculty data syncs with the Timetable picker." },
  { q: "How do I export attendance reports?", a: "Go to Analytics → tap the Download icon. Reports export as PDF." },
  { q: "How do I change my theme?", a: "Profile → Appearance → choose Light, Dark, or AMOLED." },
];

function HelpCenterModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"shortcuts" | "faq" | "about">("shortcuts");
  return (
    <Modal onClose={onClose} title="Help Center" maxWidth="max-w-lg" zIndex={200}>
      <div className="flex gap-2 mb-5">
        {(["shortcuts", "faq", "about"] as const).map((t) => (
          <motion.button key={t} whileTap={{ scale: 0.95 }} onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold capitalize transition-all ${
              tab === t ? "bg-purple-500/30 text-purple-300 border border-purple-500/40" : "glass text-white/50"
            }`}>
            {t === "shortcuts" ? "⌨️ Shortcuts" : t === "faq" ? "❓ FAQ" : "ℹ️ About"}
          </motion.button>
        ))}
      </div>

      {tab === "shortcuts" && (
        <div className="space-y-2">
          <p className="text-white/40 text-xs mb-3">Press these keys when not in an input field:</p>
          {SHORTCUTS.map(({ key, desc }) => (
            <div key={key} className="flex items-center justify-between glass rounded-xl px-4 py-2.5">
              <span className="text-white/70 text-sm">{desc}</span>
              <kbd className="px-2.5 py-1 bg-white/10 text-white/80 text-xs rounded-lg font-mono border border-white/15">{key}</kbd>
            </div>
          ))}
        </div>
      )}

      {tab === "faq" && (
        <div className="space-y-3">
          {FAQS.map(({ q, a }, i) => (
            <motion.details key={i} className="glass rounded-2xl overflow-hidden">
              <summary className="px-4 py-3 text-white text-sm font-medium cursor-pointer list-none flex items-center justify-between gap-2">
                {q} <span className="text-white/40 text-xs flex-shrink-0">▾</span>
              </summary>
              <p className="px-4 pb-4 text-white/60 text-sm leading-relaxed">{a}</p>
            </motion.details>
          ))}
        </div>
      )}

      {tab === "about" && (
        <div className="space-y-4 text-center">
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
            <Sparkles size={28} className="text-white" />
          </div>
          <div>
            <h3 className="text-white font-bold text-xl">AttendX</h3>
            <p className="text-white/50 text-sm mt-1">ClassRep Attendance Manager</p>
            <p className="text-purple-400 text-xs mt-2">v2.0.0 · Production Build</p>
          </div>
          <div className="glass rounded-2xl p-4 text-left space-y-2">
            {["Premium glassmorphism UI","AI companion + chatbot","Pattern, PIN, Password & Face login","Faculty management system","Real-time timetable engine","Analytics & PDF reports","Offline-first with localStorage"].map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-sm text-white/70">
                <CheckCircle size={13} className="text-emerald-400 flex-shrink-0" />
                {feat}
              </div>
            ))}
          </div>
          <a href="mailto:boobesh35@gmail.com" className="block text-purple-400 text-sm hover:text-purple-300 transition-colors">Contact Support →</a>
        </div>
      )}
    </Modal>
  );
}

// ─── Pattern Setup Modal ─────────────────────────────────────────────────────

function PatternSetupModal({ onClose }: { onClose: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <Modal onClose={onClose} title={patternAuth.has() ? "Change Pattern" : "Set Pattern Lock"} zIndex={200}>
      {done ? (
        <div className="text-center py-6">
          <div className="w-16 h-16 mx-auto mb-4 bg-emerald-500 rounded-full flex items-center justify-center">
            <CheckCircle size={32} className="text-white" />
          </div>
          <p className="text-white font-bold text-lg">Pattern {patternAuth.has() ? "Updated" : "Saved"}!</p>
          <p className="text-white/50 text-sm mt-1">You can now use your pattern to log in.</p>
        </div>
      ) : (
        <div>
          <PatternLock mode="setup" minDots={4}
            onComplete={(pattern) => { patternAuth.save(pattern); haptics.success(); sounds.playSuccess(); toast.success("Pattern saved!"); setDone(true); setTimeout(onClose, 1800); }}
            onError={(msg) => toast.error(msg)} />
          {patternAuth.has() && (
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => { patternAuth.remove(); toast.success("Pattern removed"); onClose(); }}
              className="w-full mt-4 py-3 glass rounded-2xl text-red-400 text-sm font-medium hover:bg-red-500/10 transition-all">
              Remove Pattern Lock
            </motion.button>
          )}
        </div>
      )}
    </Modal>
  );
}

// ─── Change PIN Modal ────────────────────────────────────────────────────────

function ChangePINModal({ onClose }: { onClose: () => void }) {
  const hasPIN = !!localStorage.getItem("userPin");
  const [currentPIN, setCurrentPIN] = useState("");
  const [newPIN, setNewPIN] = useState("");
  const [confirmPIN, setConfirmPIN] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const strength = pinStrength(newPIN);
  const onlyDigits = (v: string) => /^\d*$/.test(v);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const savedPIN = localStorage.getItem("userPin") || "";
    if (hasPIN && currentPIN !== savedPIN) { toast.error("Current PIN is incorrect"); haptics.error(); sounds.playError(); return; }
    if (newPIN.length !== 4) { toast.error("PIN must be 4 digits"); haptics.error(); sounds.playError(); return; }
    if (WEAK_PINS.has(newPIN)) { toast.error("PIN is too weak — choose a stronger one"); haptics.error(); sounds.playError(); return; }
    if (hasPIN && newPIN === currentPIN) { toast.error("New PIN must differ from current PIN"); haptics.error(); sounds.playError(); return; }
    if (newPIN !== confirmPIN) { toast.error("PINs do not match"); haptics.error(); sounds.playError(); return; }
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    localStorage.setItem("userPin", newPIN);
    haptics.success(); sounds.playSuccess();
    setIsLoading(false);
    setSuccess(true);
    setTimeout(onClose, 1800);
  };

  if (success) {
    return (
      <ModalWrapper onClose={onClose} title={hasPIN ? "Change PIN" : "Set PIN"}>
        <div className="py-8 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 300 }}
            className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-500/40">
            <CheckCircle size={40} className="text-white" />
          </motion.div>
          <p className="text-white font-bold text-xl">PIN {hasPIN ? "Changed" : "Created"}!</p>
        </div>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper onClose={onClose} title={hasPIN ? "Change PIN" : "Set PIN"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {hasPIN && (
          <div>
            <label className="block text-white/70 mb-1.5 text-xs uppercase tracking-wide text-center">Current PIN</label>
            <input type="password" inputMode="numeric" maxLength={4} value={currentPIN}
              onChange={(e) => onlyDigits(e.target.value) && setCurrentPIN(e.target.value)} required
              className="w-full px-4 py-3 rounded-xl glass text-white text-center text-2xl tracking-widest placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400/60" placeholder="••••" />
          </div>
        )}
        <div>
          <label className="block text-white/70 mb-1.5 text-xs uppercase tracking-wide text-center">{hasPIN ? "New PIN" : "PIN"}</label>
          <input type="password" inputMode="numeric" maxLength={4} value={newPIN}
            onChange={(e) => onlyDigits(e.target.value) && setNewPIN(e.target.value)} required
            className="w-full px-4 py-3 rounded-xl glass text-white text-center text-2xl tracking-widest placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400/60" placeholder="••••" />
          {newPIN.length === 4 && <p className={`text-xs mt-1 text-center font-semibold ${strength.color}`}>{strength.label}</p>}
        </div>
        <div>
          <label className="block text-white/70 mb-1.5 text-xs uppercase tracking-wide text-center">Confirm PIN</label>
          <input type="password" inputMode="numeric" maxLength={4} value={confirmPIN}
            onChange={(e) => onlyDigits(e.target.value) && setConfirmPIN(e.target.value)} required
            className="w-full px-4 py-3 rounded-xl glass text-white text-center text-2xl tracking-widest placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400/60" placeholder="••••" />
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit"
          disabled={isLoading || newPIN.length !== 4 || confirmPIN.length !== 4 || (hasPIN && currentPIN.length !== 4)}
          className="w-full py-4 bg-white text-purple-600 rounded-xl font-semibold disabled:opacity-50">
          {isLoading ? <LoadingSpinner size="sm" className="text-purple-600" /> : (hasPIN ? "Change PIN" : "Set PIN")}
        </motion.button>
      </form>
    </ModalWrapper>
  );
}

// ─── Backup Modal ────────────────────────────────────────────────────────────

const BACKUP_STEPS = [
  { label: "Collecting data",   icon: "📦" },
  { label: "Encrypting fields", icon: "🔒" },
  { label: "Packaging file",    icon: "🗜️" },
  { label: "Ready to download", icon: "✅" },
];

const BACKUP_SUCCESS_ITEMS = [
  "Students & attendance",
  "Faculty & timetable",
  "Settings & preferences",
  "Security data",
  "AI & notifications",
];

function BackupModal({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<"idle" | "progress" | "success" | "error">("idle");
  const [stepIdx, setStepIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const handleBackup = async () => {
    setPhase("progress");
    setStepIdx(0);
    setProgress(0);

    try {
      // Step 0: Collecting
      setStepIdx(0);
      await new Promise(r => setTimeout(r, 500));
      setProgress(20);

      // Step 1: Encrypting
      setStepIdx(1);
      await new Promise(r => setTimeout(r, 600));
      setProgress(50);

      const backup = createBackup();

      // Step 2: Packaging
      setStepIdx(2);
      await new Promise(r => setTimeout(r, 500));
      setProgress(80);

      downloadBackup(backup);

      // Record in backup history
      try {
        const backupBytes = new Blob([JSON.stringify(backup)]).size;
        const setupData = (() => { try { return JSON.parse(localStorage.getItem("setupData") || "{}"); } catch { return {}; } })();
        const label = `Backup_${new Date().toLocaleDateString("en", { month: "short", day: "numeric", year: "2-digit" }).replace(/\s/g, "")}`;
        backupHistory.add({
          name: label,
          createdAt: new Date().toISOString(),
          sizeBytes: backupBytes,
          version: backup._meta?.version ?? "2.0",
          type: "manual",
          data: btoa(JSON.stringify(backup)).slice(0, 200000), // cap stored data
        });
        recordBackupDone();
        activityLog.add("backup_created", label);
      } catch { /* non-critical */ }

      // Step 3: Done
      setStepIdx(3);
      setProgress(100);
      await new Promise(r => setTimeout(r, 400));

      setPhase("success");
      haptics.success(); sounds.playSuccess();
      tts.backupCompleted?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Backup failed.");
      setPhase("error");
      haptics.error?.(); sounds.playError?.();
    }
  };

  // ── Success screen
  if (phase === "success") {
    return (
      <ModalWrapper onClose={onClose} title="Backup Data">
        <div className="py-6 text-center space-y-5">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 280 }}
            className="w-20 h-20 mx-auto bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-500/40">
            <CheckCircle size={40} className="text-white" />
          </motion.div>
          <div>
            <p className="text-white font-bold text-xl">Backup Created Successfully</p>
            <p className="text-white/50 text-sm mt-1">Your file has been downloaded.</p>
          </div>
          <div className="glass rounded-2xl p-4 text-left border border-white/10 space-y-2">
            <p className="text-xs text-green-400 font-semibold uppercase tracking-widest mb-3">Saved</p>
            {BACKUP_SUCCESS_ITEMS.map((item, i) => (
              <motion.div key={item} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07 }}
                className="flex items-center gap-2 text-sm text-white/80">
                <CheckCircle size={14} className="text-green-400 shrink-0" />
                {item}
              </motion.div>
            ))}
          </div>
          <motion.button whileTap={{ scale: 0.97 }} onClick={onClose}
            className="w-full py-3 rounded-2xl font-semibold text-white"
            style={{ background: "linear-gradient(135deg,#4ade80,#22c55e)", boxShadow: "0 4px 20px rgba(74,222,128,0.3)" }}>
            Done
          </motion.button>
        </div>
      </ModalWrapper>
    );
  }

  // ── Error screen
  if (phase === "error") {
    return (
      <ModalWrapper onClose={onClose} title="Backup Data">
        <div className="py-8 text-center space-y-4">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 280 }}
            className="w-20 h-20 mx-auto bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40">
            <AlertTriangle size={36} className="text-white" />
          </motion.div>
          <p className="text-white font-bold text-lg">Backup Failed</p>
          <p className="text-white/50 text-sm">{errorMsg}</p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <motion.button whileTap={{ scale: 0.97 }} onClick={onClose}
              className="py-3 glass rounded-2xl text-white/70 font-medium border border-white/20">Close</motion.button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => { setPhase("idle"); setProgress(0); setStepIdx(0); }}
              className="py-3 rounded-2xl font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>Retry</motion.button>
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Progress screen
  if (phase === "progress") {
    return (
      <ModalWrapper onClose={() => {}} title="Backup Data">
        <div className="py-6 space-y-6">
          {/* Circular progress */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-24 h-24">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                <motion.circle cx="48" cy="48" r="40" fill="none"
                  stroke="url(#backupGrad)" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  animate={{ strokeDashoffset: 2 * Math.PI * 40 * (1 - progress / 100) }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
                <defs>
                  <linearGradient id="backupGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="100%" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white font-bold text-lg">{progress}%</span>
              </div>
            </div>
            <motion.p key={stepIdx} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className="text-white/80 font-medium text-sm">
              {BACKUP_STEPS[stepIdx]?.icon} {BACKUP_STEPS[stepIdx]?.label}…
            </motion.p>
          </div>
          {/* Step list */}
          <div className="space-y-2">
            {BACKUP_STEPS.map((step, i) => {
              const done = i < stepIdx || (i === stepIdx && progress === 100);
              const active = i === stepIdx && progress < 100;
              return (
                <motion.div key={step.label}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${active ? "glass border border-purple-500/30 bg-purple-500/10" : done ? "opacity-70" : "opacity-30"}`}>
                  {done ? <CheckCircle size={16} className="text-green-400 shrink-0" />
                    : active ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 rounded-full border-2 border-purple-400 border-t-transparent shrink-0" />
                    : <div className="w-4 h-4 rounded-full border-2 border-white/20 shrink-0" />}
                  <span className="text-sm text-white/80">{step.label}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Idle (initial) screen
  return (
    <ModalWrapper onClose={onClose} title="Backup Data">
      <div className="text-center py-4 space-y-5">
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center"
          style={{ background: "linear-gradient(135deg,rgba(167,139,250,0.2),rgba(244,114,182,0.2))", border: "1px solid rgba(167,139,250,0.3)" }}>
          <Download size={36} className="text-purple-400" />
        </motion.div>
        <div>
          <p className="text-white font-semibold">Create Full Backup</p>
          <p className="text-white/50 text-sm mt-1 leading-relaxed">
            Exports all your data — students, attendance, timetable, settings, and security — into a single encrypted <span className="text-purple-300 font-medium">.atbx</span> file.
          </p>
        </div>
        <div className="glass rounded-2xl p-3 border border-white/10 text-left space-y-1.5">
          {BACKUP_SUCCESS_ITEMS.map(item => (
            <div key={item} className="flex items-center gap-2 text-xs text-white/60">
              <div className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />
              {item}
            </div>
          ))}
        </div>
        <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={handleBackup}
          className="w-full py-3.5 rounded-2xl font-semibold text-white flex items-center justify-center gap-2"
          style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", boxShadow: "0 4px 20px rgba(167,139,250,0.35)" }}>
          <Download size={18} />
          Download Backup
        </motion.button>
      </div>
    </ModalWrapper>
  );
}

// ─── Restore Modal ───────────────────────────────────────────────────────────

type RestorePhase = "idle" | "preview" | "confirm" | "progress" | "success" | "error";

const RESTORE_STEPS = [
  { label: "Validating backup" },
  { label: "Restoring students" },
  { label: "Restoring timetable" },
  { label: "Restoring attendance" },
  { label: "Restoring settings" },
  { label: "Restoring security" },
  { label: "Finishing up" },
];

function RestoreModal({ onClose }: { onClose: () => void }) {
  const [phase, setPhase]               = useState<RestorePhase>("idle");
  const [isDragOver, setIsDragOver]     = useState(false);
  const [stepIdx, setStepIdx]           = useState(0);
  const [restoreProgress, setRestoreProgress] = useState(0);
  const [errorMsg, setErrorMsg]         = useState("");
  const [previewData, setPreviewData]   = useState<{ backup: any; stats: any; content: string } | null>(null);
  const fileInputRef                    = useRef<HTMLInputElement>(null);

  const openFilePicker = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    fileInputRef.current?.click();
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const result = parseBackupFile(content);
      if (!result.ok) {
        setErrorMsg(result.error);
        setPhase("error");
        haptics.error?.(); sounds.playError?.();
        return;
      }
      setPreviewData({ backup: result.backup, stats: result.stats, content });
      setPhase("preview");
    };
    reader.onerror = () => {
      setErrorMsg("Could not read the file. Please try again.");
      setPhase("error");
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleRestore = async () => {
    if (!previewData) return;
    setPhase("progress");
    setStepIdx(0);
    setRestoreProgress(0);

    try {
      for (let i = 0; i < RESTORE_STEPS.length; i++) {
        setStepIdx(i);
        setRestoreProgress(Math.round(((i + 1) / RESTORE_STEPS.length) * 85));
        await new Promise(r => setTimeout(r, 380 + Math.random() * 220));
      }

      const result = restoreFromBackup(previewData.backup);
      if (!result.ok) throw new Error(result.error ?? "Restore failed.");

      setRestoreProgress(100);
      await new Promise(r => setTimeout(r, 300));
      setPhase("success");
      haptics.success(); sounds.playSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Restore failed.");
      setPhase("error");
      haptics.error?.(); sounds.playError?.();
    }
  };

  // ── Success
  if (phase === "success") {
    return (
      <ModalWrapper onClose={() => {}} title="Restore Data">
        <div className="py-6 text-center space-y-5">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 280 }}
            className="w-20 h-20 mx-auto bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-500/40">
            <CheckCircle size={40} className="text-white" />
          </motion.div>
          <div>
            <p className="text-white font-bold text-xl">Restore Completed</p>
            <p className="text-white/50 text-sm mt-1">Everything has been restored.</p>
          </div>
          <p className="text-white/40 text-xs">Restarting AttendX…</p>
          <motion.div animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
            className="h-1 rounded-full overflow-hidden bg-white/10">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-green-400 to-emerald-500"
              initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 2.5, ease: "easeInOut" }}
              onAnimationComplete={() => { onClose(); setTimeout(() => window.location.reload(), 100); }} />
          </motion.div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Error
  if (phase === "error") {
    return (
      <ModalWrapper onClose={onClose} title="Restore Data">
        <div className="py-8 text-center space-y-4">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 280 }}
            className="w-20 h-20 mx-auto bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40">
            <AlertTriangle size={36} className="text-white" />
          </motion.div>
          <p className="text-white font-bold text-lg">Restore Failed</p>
          <p className="text-white/50 text-sm leading-relaxed">{errorMsg}</p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <motion.button whileTap={{ scale: 0.97 }} onClick={onClose}
              className="py-3 glass rounded-2xl text-white/70 font-medium border border-white/20">Close</motion.button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setPhase("idle")}
              className="py-3 rounded-2xl font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}>Try Again</motion.button>
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Progress
  if (phase === "progress") {
    return (
      <ModalWrapper onClose={() => {}} title="Restore Data">
        <div className="py-6 space-y-6">
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-24 h-24">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                <motion.circle cx="48" cy="48" r="40" fill="none"
                  stroke="url(#restoreGrad)" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  animate={{ strokeDashoffset: 2 * Math.PI * 40 * (1 - restoreProgress / 100) }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
                <defs>
                  <linearGradient id="restoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white font-bold text-lg">{restoreProgress}%</span>
              </div>
            </div>
            <motion.p key={stepIdx} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className="text-white/80 font-medium text-sm">
              {RESTORE_STEPS[Math.min(stepIdx, RESTORE_STEPS.length - 1)]?.label}…
            </motion.p>
          </div>
          <div className="space-y-2">
            {RESTORE_STEPS.map((step, i) => {
              const done   = i < stepIdx;
              const active = i === stepIdx;
              return (
                <motion.div key={step.label}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${active ? "glass border border-green-500/30 bg-green-500/10" : done ? "opacity-70" : "opacity-30"}`}>
                  {done ? <CheckCircle size={16} className="text-green-400 shrink-0" />
                    : active ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 rounded-full border-2 border-green-400 border-t-transparent shrink-0" />
                    : <div className="w-4 h-4 rounded-full border-2 border-white/20 shrink-0" />}
                  <span className="text-sm text-white/80">{step.label}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Confirm
  if (phase === "confirm" && previewData) {
    return (
      <ModalWrapper onClose={() => setPhase("preview")} title="Restore Data">
        <div className="py-4 space-y-5">
          <div className="glass rounded-2xl p-4 border border-amber-500/30 bg-amber-500/10 flex gap-3">
            <AlertTriangle size={20} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-400 font-semibold text-sm">Warning</p>
              <p className="text-white/70 text-xs mt-1 leading-relaxed">
                Restoring will <span className="text-white font-medium">replace your current data</span>. This cannot be undone. Make sure you have a backup of your current data first.
              </p>
            </div>
          </div>
          <p className="text-white/60 text-sm text-center">Do you want to proceed with restoring this backup?</p>
          <div className="grid grid-cols-2 gap-3">
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setPhase("preview")}
              className="py-3 glass rounded-2xl text-white/70 font-medium border border-white/20">Cancel</motion.button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={handleRestore}
              className="py-3 rounded-2xl font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#34d399,#059669)", boxShadow: "0 4px 20px rgba(52,211,153,0.3)" }}>
              Restore Now
            </motion.button>
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Preview
  if (phase === "preview" && previewData) {
    const { stats } = previewData;
    return (
      <ModalWrapper onClose={onClose} title="Restore Data">
        <div className="space-y-4">
          <div className="glass rounded-2xl p-4 border border-white/10 space-y-3">
            <p className="text-xs text-purple-400 font-semibold uppercase tracking-widest">Backup Details</p>
            {[
              ["Backup Date",    formatBackupDate(stats.createdAt)],
              ["App Version",    stats.appVersion],
              ["Students",       String(stats.studentCount)],
              ["Faculty",        String(stats.facultyCount)],
              ["Attendance Days",String(stats.attendanceDays)],
              ["Timetable Slots",String(stats.timetableSlots)],
              ["File Size",      formatBytes(stats.fileSizeBytes)],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between items-center text-sm">
                <span className="text-white/50">{label}</span>
                <span className="text-white font-medium">{val}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setPhase("idle")}
              className="py-3 glass rounded-2xl text-white/70 font-medium border border-white/20">Back</motion.button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setPhase("confirm")}
              className="py-3 rounded-2xl font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", boxShadow: "0 4px 20px rgba(167,139,250,0.35)" }}>
              Restore
            </motion.button>
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // ── Idle (drop zone + picker)
  return (
    <ModalWrapper onClose={onClose} title="Restore Data">
      <input ref={fileInputRef} type="file" accept=".atbx,.json"
        onChange={handleFileChange} className="hidden" aria-hidden="true" />

      <div className="space-y-4">
        {/* Drag & drop zone */}
        <motion.div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          animate={{ borderColor: isDragOver ? "rgba(167,139,250,0.8)" : "rgba(255,255,255,0.15)",
                     backgroundColor: isDragOver ? "rgba(167,139,250,0.12)" : "rgba(255,255,255,0.04)" }}
          className="rounded-2xl border-2 border-dashed p-8 flex flex-col items-center gap-3 cursor-pointer transition-all"
          onClick={openFilePicker}
          style={{ minHeight: 160 }}>
          <motion.div animate={{ scale: isDragOver ? 1.15 : 1 }} transition={{ type: "spring", stiffness: 300 }}
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,rgba(167,139,250,0.2),rgba(244,114,182,0.2))", border: "1px solid rgba(167,139,250,0.3)" }}>
            <Upload size={26} className="text-purple-400" />
          </motion.div>
          <div className="text-center">
            <p className="text-white font-medium text-sm">Drop your backup here</p>
            <p className="text-white/40 text-xs mt-1">or tap to browse files</p>
          </div>
          <div className="flex items-center gap-2 text-white/30 text-xs">
            <div className="h-px w-12 bg-white/20" />
            <span>.atbx files only</span>
            <div className="h-px w-12 bg-white/20" />
          </div>
        </motion.div>

        <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={openFilePicker}
          className="w-full py-3.5 rounded-2xl font-semibold text-white flex items-center justify-center gap-2"
          style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", boxShadow: "0 4px 20px rgba(167,139,250,0.35)" }}>
          <Upload size={18} />
          Select Backup File
        </motion.button>
        <p className="text-center text-white/30 text-xs">
          Supports AttendX backup files (<span className="text-purple-300">.atbx</span>)
        </p>
      </div>
    </ModalWrapper>
  );
}

// ─── End Semester Modal ──────────────────────────────────────────────────────

function EndSemesterModal({ onClose }: { onClose: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const setupData = getSetup();
  const students = storage.getStudents();

  const handleEndSemester = () => {
    const backup = storage.createBackup();
    const timestamp = format(new Date(), "yyyy-MM-dd_HHmmss");
    localStorage.setItem(`semester_archive_${timestamp}`, backup);
    localStorage.setItem("students", JSON.stringify([]));
    localStorage.setItem("attendanceRecords", JSON.stringify({}));
    toast.success("Semester ended! Data archived."); haptics.success(); sounds.playSuccess();
    onClose();
  };

  return (
    <ModalWrapper onClose={onClose} title="End Semester">
      <AnimatePresence mode="wait">
        {!confirmed ? (
          <motion.div key="info" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-center py-4">
            <div className="relative w-20 h-20 mx-auto mb-5">
              <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.5, 0.3] }} transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 bg-red-500/30 rounded-full" />
              <div className="absolute inset-0 bg-red-500/15 rounded-full flex items-center justify-center border border-red-500/30">
                <AnimatedIcon icon={Archive} size={36} iconCls="text-red-400" anim="shake" />
              </div>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">End This Semester?</h3>
            <p className="text-white/60 text-sm mb-5 leading-relaxed">This action will archive attendance records and cannot be undone easily.</p>
            <div className="glass rounded-xl p-4 text-left space-y-2 mb-6 border border-red-500/20">
              <p className="text-xs text-red-400 font-semibold uppercase tracking-widest mb-3">Semester Details</p>
              {[
                ["Semester", setupData.semester || "—"],
                ["Department", setupData.department || "—"],
                ["Total Students", String(students.length)],
                ["Archive Date", format(new Date(), "dd MMM yyyy")],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-white/60">{label}</span>
                  <span className="text-white font-medium">{val}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={onClose}
                className="py-3 glass rounded-xl text-white font-medium border border-white/20 hover:bg-white/10 transition-all">Cancel</motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConfirmed(true)}
                className="py-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-400 font-medium hover:bg-red-500/30 transition-all">Continue →</motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="confirm" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="text-center py-4">
            <motion.div animate={{ rotate: [-3, 3, -3, 3, 0] }} transition={{ duration: 0.5, delay: 0.1 }}
              className="w-16 h-16 mx-auto mb-4 bg-red-500/20 rounded-2xl flex items-center justify-center border border-red-500/40">
              <CheckCircle className="w-8 h-8 text-red-400" />
            </motion.div>
            <h3 className="text-white font-bold text-lg mb-2">Final Confirmation</h3>
            <p className="text-white/60 text-sm mb-1">Are you sure you want to end this semester?</p>
            <p className="text-red-400/80 text-xs mb-6">This action will archive attendance records and cannot be undone easily.</p>
            <div className="grid grid-cols-2 gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConfirmed(false)}
                className="py-3 glass rounded-xl text-white font-medium border border-white/20 hover:bg-white/10 transition-all">Cancel</motion.button>
              <motion.button whileHover={{ scale: 1.02, boxShadow: "0 0 24px rgba(239,68,68,0.5)" }} whileTap={{ scale: 0.97 }}
                onClick={handleEndSemester}
                className="py-3 bg-red-600 text-white rounded-xl font-semibold border border-red-400/30 transition-all"
                style={{ boxShadow: "0 0 16px rgba(239,68,68,0.35)" }}>
                End Semester
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalWrapper>
  );
}

// ─── Timetable Builder ───────────────────────────────────────────────────────

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
type Day = typeof DAYS_OF_WEEK[number];

interface CustomTimetable {
  collegeName: string; startTime: string; periodDuration: number;
  periodsPerDay: number; workingDays: Day[]; breakAfterPeriod: number;
  breakDuration: number; subjects: string[]; schedule: Partial<Record<Day, string[]>>;
}

const DEFAULT_TIMETABLE: CustomTimetable = {
  collegeName: "", startTime: "09:00", periodDuration: 60, periodsPerDay: 6,
  workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"], breakAfterPeriod: 3,
  breakDuration: 15, subjects: [], schedule: {},
};

function loadCustomTimetable(): CustomTimetable {
  try {
    const raw = localStorage.getItem("custom_timetable");
    if (!raw) return { ...DEFAULT_TIMETABLE };
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_TIMETABLE, ...parsed };
    return {
      ...merged,
      workingDays: Array.isArray(merged.workingDays) ? merged.workingDays : [...DEFAULT_TIMETABLE.workingDays],
      subjects: Array.isArray(merged.subjects) ? merged.subjects : [...DEFAULT_TIMETABLE.subjects],
    };
  } catch { return { ...DEFAULT_TIMETABLE }; }
}

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function EditTimetableModal({ onClose }: { onClose: () => void }) {
  const [template, setTemplate] = useState<"default" | "custom">("custom");
  const [data, setData] = useState<CustomTimetable>(loadCustomTimetable);
  const [subjectInput, setSubjectInput] = useState("");
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof CustomTimetable>(key: K, value: CustomTimetable[K]) =>
    setData(prev => ({ ...prev, [key]: value }));

  const toggleDay = (day: Day) =>
    set("workingDays", data.workingDays.includes(day)
      ? data.workingDays.filter(d => d !== day)
      : [...data.workingDays, day]);

  const addSubject = () => {
    const s = subjectInput.trim();
    if (!s || data.subjects.includes(s)) return;
    set("subjects", [...data.subjects, s]);
    setSubjectInput("");
  };

  const removeSubject = (s: string) => set("subjects", data.subjects.filter(x => x !== s));

  const setDaySubject = (day: Day, period: number, subject: string) => {
    const prev = data.schedule[day] ?? Array(data.periodsPerDay).fill("");
    const next = [...prev];
    next[period] = subject;
    set("schedule", { ...data.schedule, [day]: next });
  };

  const handleSave = () => {
    localStorage.setItem("custom_timetable", JSON.stringify(data));
    setSaved(true);
    haptics.success(); sounds.playSuccess();
    toast.success("Custom timetable saved!");
    setTimeout(() => setSaved(false), 2000);
  };

  const periodTimes: string[] = [];
  let cursor = data.startTime;
  for (let i = 0; i < data.periodsPerDay; i++) {
    periodTimes.push(cursor);
    cursor = addMinutes(cursor, data.periodDuration);
    if (i + 1 === data.breakAfterPeriod) cursor = addMinutes(cursor, data.breakDuration);
  }

  const inputCls = "w-full px-3 py-2.5 rounded-xl glass text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50 placeholder-white/30";
  const labelCls = "block text-white/55 text-xs font-semibold uppercase tracking-widest mb-1.5";

  return (
    <BottomSheet isOpen onClose={onClose} title="Timetable Builder" size="xl" zIndex={220}>
      <div className="grid grid-cols-2 gap-3 mb-5">
        {(["default", "custom"] as const).map(t => (
          <motion.button key={t} whileTap={{ scale: 0.97 }} onClick={() => setTemplate(t)}
            className={`relative p-4 rounded-2xl text-left transition-all overflow-hidden ${template === t ? "border-2 border-purple-500/70" : "glass border border-white/10"}`}
            style={template === t ? { boxShadow: "0 0 20px rgba(167,139,250,0.3)" } : {}}>
            {template === t && <motion.div layoutId="template-glow" className="absolute inset-0 rounded-2xl pointer-events-none" style={{ background: "rgba(167,139,250,0.08)" }} />}
            <span className="text-lg mb-1 block">{t === "default" ? "🔒" : "✏️"}</span>
            <p className="text-white font-semibold text-sm">{t === "default" ? "Default Template" : "My College"}</p>
            <p className="text-white/45 text-xs mt-0.5">{t === "default" ? "Read only" : "Fully customizable"}</p>
          </motion.button>
        ))}
      </div>

      {template === "default" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="glass rounded-2xl p-4">
            <p className="text-white/50 text-xs mb-3 uppercase tracking-widest">Standard College Schedule</p>
            {["08:40–09:30 Period 1","09:30–10:20 Period 2","10:20–10:40 Break","10:40–11:30 Period 3","11:30–12:20 Period 4","12:20–13:25 Lunch","13:25–14:10 Period 5","14:10–14:55 Period 6","14:55–15:10 Break","15:10–15:55 Period 7","15:55–16:40 Period 8"].map((row, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                className={`flex items-center gap-3 py-2 px-3 rounded-xl mb-1 ${row.includes("Break") || row.includes("Lunch") ? "bg-amber-500/10 text-amber-400/80" : "bg-white/5 text-white/80"} text-sm`}>
                {row}
              </motion.div>
            ))}
          </div>
          <p className="text-white/30 text-xs text-center">This template cannot be edited</p>
        </motion.div>
      )}

      {template === "custom" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <div>
            <label className={labelCls}>College Name</label>
            <input value={data.collegeName} onChange={e => set("collegeName", e.target.value)} className={inputCls} placeholder="e.g. Sri Venkateswara College" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Start Time</label>
              <input type="time" value={data.startTime} onChange={e => set("startTime", e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Period Duration</label>
              <div className="space-y-1.5">
                <input type="range" min={30} max={90} step={5} value={data.periodDuration} onChange={e => set("periodDuration", Number(e.target.value))} className="w-full accent-purple-500" />
                <p className="text-purple-400 text-xs text-right">{data.periodDuration} min</p>
              </div>
            </div>
          </div>
          <div>
            <label className={labelCls}>Periods Per Day: {data.periodsPerDay}</label>
            <input type="range" min={1} max={10} value={data.periodsPerDay} onChange={e => set("periodsPerDay", Number(e.target.value))} className="w-full accent-purple-500" />
          </div>
          <div>
            <label className={labelCls}>Working Days</label>
            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map(day => (
                <motion.button key={day} whileTap={{ scale: 0.9 }} onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${data.workingDays.includes(day) ? "bg-purple-500/35 text-purple-300 border border-purple-500/50" : "glass text-white/50"}`}>
                  {day}
                </motion.button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Break After Period</label>
              <input type="number" min={1} max={data.periodsPerDay} value={data.breakAfterPeriod} onChange={e => set("breakAfterPeriod", Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Break Duration</label>
              <div className="space-y-1.5">
                <input type="range" min={5} max={60} step={5} value={data.breakDuration} onChange={e => set("breakDuration", Number(e.target.value))} className="w-full accent-purple-500" />
                <p className="text-purple-400 text-xs text-right">{data.breakDuration} min</p>
              </div>
            </div>
          </div>
          <div>
            <label className={labelCls}>Subjects</label>
            <div className="flex gap-2 mb-2">
              <input value={subjectInput} onChange={e => setSubjectInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addSubject())}
                className={`${inputCls} flex-1`} placeholder="Type subject & press Enter" />
              <motion.button whileTap={{ scale: 0.9 }} onClick={addSubject} className="px-3 bg-purple-600 text-white rounded-xl text-sm font-semibold">+</motion.button>
            </div>
            {data.subjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {data.subjects.map(s => (
                  <motion.span key={s} layout initial={{ scale: 0 }} animate={{ scale: 1 }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-lg">
                    {s}
                    <button onClick={() => removeSubject(s)} className="hover:text-red-400 transition-colors"><X size={10} /></button>
                  </motion.span>
                ))}
              </div>
            )}
          </div>

          {data.workingDays.length > 0 && data.subjects.length > 0 && (
            <div>
              <label className={labelCls}>Weekly Schedule</label>
              <div className="space-y-3">
                {data.workingDays.map(day => (
                  <div key={day} className="glass rounded-2xl p-3">
                    <p className="text-white/60 text-xs font-semibold mb-2">{day}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Array.from({ length: data.periodsPerDay }, (_, pi) => (
                        <select key={pi} value={(data.schedule[day] ?? [])[pi] ?? ""}
                          onChange={e => setDaySubject(day, pi, e.target.value)}
                          className="px-2 py-1.5 rounded-lg glass text-white text-xs focus:outline-none focus:ring-1 focus:ring-purple-400/50">
                          <option value="" className="bg-gray-900">P{pi + 1} — Free</option>
                          {data.subjects.map(s => <option key={s} value={s} className="bg-gray-900">{s}</option>)}
                        </select>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {periodTimes.length > 0 && (
            <div>
              <label className={labelCls}>Preview</label>
              <div className="glass rounded-2xl overflow-hidden">
                {periodTimes.map((time, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                    className="flex items-center gap-3 px-4 py-2.5 border-b border-white/5 last:border-0">
                    <span className="text-white/40 text-xs font-mono w-20 flex-shrink-0">{time}</span>
                    <span className="text-white/70 text-xs">Period {i + 1}</span>
                    {i + 1 === data.breakAfterPeriod && <span className="ml-auto text-amber-400/70 text-xs">→ Break {data.breakDuration}m</span>}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleSave}
            className="w-full py-4 rounded-2xl font-semibold text-white transition-all relative overflow-hidden"
            style={{
              background: saved ? "linear-gradient(135deg,#10b981,#34d399)" : "linear-gradient(135deg,#a78bfa,#f472b6)",
              boxShadow: saved ? "0 4px 20px rgba(16,185,129,0.4)" : "0 4px 20px rgba(167,139,250,0.4)",
            }}>
            {saved ? "✓ Saved!" : "Save Timetable"}
          </motion.button>
        </motion.div>
      )}
    </BottomSheet>
  );
}

// ─── TTS Settings Modal ──────────────────────────────────────────────────────

function TTSSettingsModal({ onClose }: { onClose: () => void }) {
  const [volume, setVolume] = useState(tts.getVolumeValue() * 100);
  const [rate, setRate] = useState(tts.getRateValue());
  const [voiceType, setVoiceType] = useState<'male' | 'female'>(tts.getVoiceTypeValue());

  return (
    <ModalWrapper onClose={onClose} title="Voice Alert Settings">
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-white/70 text-sm font-medium">Volume</label>
            <span className="text-white font-bold">{Math.round(volume)}%</span>
          </div>
          <input type="range" min="0" max="100" value={volume}
            onChange={(e) => { setVolume(Number(e.target.value)); tts.setVolume(Number(e.target.value) / 100); }}
            className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer"
            style={{ background: `linear-gradient(to right, rgb(139,92,246) 0%, rgb(139,92,246) ${volume}%, rgba(255,255,255,0.1) ${volume}%, rgba(255,255,255,0.1) 100%)` }} />
        </div>
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-white/70 text-sm font-medium">Speech Speed</label>
            <span className="text-white font-bold">{rate.toFixed(1)}x</span>
          </div>
          <input type="range" min="0.5" max="2" step="0.1" value={rate}
            onChange={(e) => { setRate(Number(e.target.value)); tts.setRate(Number(e.target.value)); }}
            className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer"
            style={{ background: `linear-gradient(to right, rgb(139,92,246) 0%, rgb(139,92,246) ${((rate - 0.5) / 1.5) * 100}%, rgba(255,255,255,0.1) ${((rate - 0.5) / 1.5) * 100}%, rgba(255,255,255,0.1) 100%)` }} />
          <div className="flex justify-between text-xs text-white/40 mt-1"><span>Slower</span><span>Faster</span></div>
        </div>
        <div>
          <label className="text-white/70 text-sm font-medium mb-3 block">Voice Type</label>
          <div className="grid grid-cols-2 gap-3">
            {(["female", "male"] as const).map(type => (
              <motion.button key={type} whileTap={{ scale: 0.97 }} onClick={() => { setVoiceType(type); tts.setVoiceType(type); }}
                className={`py-3 rounded-xl font-medium transition-all capitalize ${voiceType === type ? "bg-purple-600 text-white shadow-lg" : "glass text-white/70 hover:bg-white/10"}`}>
                {type}
              </motion.button>
            ))}
          </div>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => { tts.speak("This is a test of the voice alert system."); haptics.light(); }}
          className="w-full py-3 glass rounded-xl text-white font-medium hover:bg-white/20 transition-all flex items-center justify-center gap-2">
          <AnimatedIcon icon={Volume2} size={18} anim="signal" />
          Test Voice
        </motion.button>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => { toast.success("Voice settings saved!"); haptics.success(); sounds.playSuccess(); onClose(); }}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/30">
          Save Settings
        </motion.button>
      </div>
    </ModalWrapper>
  );
}

// ─── App Share Button ────────────────────────────────────────────────────────

const APP_URL   = "https://attendx-nova.vercel.app/";
const APP_NAME  = "AttendX";
const SHARE_MSG = `Check out AttendX — a smart attendance manager for class representatives!`;

const PLATFORMS = [
  { name: "WhatsApp",  emoji: "💬", color: "#25D366", url: `https://wa.me/?text=${encodeURIComponent(SHARE_MSG + " " + APP_URL)}` },
  { name: "Telegram",  emoji: "✈️", color: "#0088cc", url: `https://t.me/share/url?url=${encodeURIComponent(APP_URL)}&text=${encodeURIComponent(SHARE_MSG)}` },
  { name: "Twitter/X", emoji: "🐦", color: "#1DA1F2", url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_MSG)}&url=${encodeURIComponent(APP_URL)}` },
  { name: "Facebook",  emoji: "👥", color: "#1877F2", url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(APP_URL)}` },
  { name: "LinkedIn",  emoji: "💼", color: "#0077B5", url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(APP_URL)}` },
  { name: "Gmail",     emoji: "📧", color: "#EA4335", url: `mailto:?subject=${encodeURIComponent(APP_NAME)}&body=${encodeURIComponent(SHARE_MSG + " " + APP_URL)}` },
  { name: "Threads",   emoji: "🧵", color: "#888",    url: `https://www.threads.net/intent/post?text=${encodeURIComponent(SHARE_MSG + " " + APP_URL)}` },
  { name: "Instagram", emoji: "📸", color: "#E1306C", url: null },
  { name: "Copy Link", emoji: "🔗", color: "#a78bfa", url: null },
] as const;

function AppShareButton() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const btnRef = useRef<HTMLDivElement>(null);

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: APP_NAME, text: SHARE_MSG, url: APP_URL }).catch(() => {});
    } else {
      btnRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setSheetOpen(true), 350);
    }
    sounds.playClick();
    haptics.light();
  };

  return (
    <>
      <motion.div ref={btnRef} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.27 }} className="relative">
        <div className="absolute inset-0 rounded-3xl pointer-events-none"
          style={{ padding: "1.5px", background: "linear-gradient(135deg,#a78bfa,#f472b6,#38bdf8,#a78bfa)", backgroundSize: "300% 300%", animation: "borderFlow 3s linear infinite", mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)", maskComposite: "exclude", WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)", WebkitMaskComposite: "xor", borderRadius: "1.5rem" }} />
        <motion.div className="absolute inset-0 rounded-3xl pointer-events-none" animate={{ opacity: [0.3, 0.7, 0.3] }} transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          style={{ background: "radial-gradient(circle at 50% 50%, rgba(167,139,250,0.25) 0%, transparent 70%)", filter: "blur(8px)" }} />
        <motion.button onClick={handleShare} whileHover={{ scale: 1.02, boxShadow: "0 0 40px rgba(167,139,250,0.5)" }} whileTap={{ scale: 0.97 }}
          className="relative w-full rounded-3xl p-5 flex items-center gap-4 text-left overflow-hidden"
          style={{ background: "linear-gradient(135deg,rgba(139,92,246,0.25),rgba(244,114,182,0.15))", backdropFilter: "blur(16px)" }}>
          {[...Array(5)].map((_, i) => (
            <motion.div key={i} className="absolute w-1.5 h-1.5 rounded-full pointer-events-none"
              style={{ left: `${15 + i * 18}%`, top: `${20 + (i % 3) * 25}%`, background: i % 2 === 0 ? "#a78bfa" : "#f472b6", opacity: 0.4 }}
              animate={{ y: [0, -10, 0], opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 2 + i * 0.5, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }} />
          ))}
          <motion.div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", boxShadow: "0 4px 16px rgba(167,139,250,0.4)" }} whileHover={{ rotate: 10 }}>
            <Share2 size={22} className="text-white" />
          </motion.div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-base">Share AttendX</p>
            <p className="text-white/55 text-sm">Invite your classmates</p>
          </div>
          <motion.div animate={{ x: [0, 4, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }} className="text-white/40 text-xl">→</motion.div>
        </motion.button>
      </motion.div>
      <AppShareSheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}

function AppShareSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [qrDone, setQrDone] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(APP_URL);
      setCopied(true);
      haptics.success(); sounds.playSuccess();
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 3000);
    } catch { toast.error("Failed to copy link"); }
  };

  const downloadQR = () => {
    const svg = document.getElementById("share-qr-svg");
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgData], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "attendx-qr.svg"; a.click();
    URL.revokeObjectURL(url);
    setQrDone(true);
    setTimeout(() => setQrDone(false), 2000);
    haptics.success(); sounds.playSuccess();
  };

  const openPlatform = (url: string | null, name: string) => {
    haptics.light(); sounds.playClick();
    if (!url || name === "Copy Link" || name === "Instagram") copyLink();
    else window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Share AttendX 🚀" size="xl" zIndex={220}>
      <p className="text-white/50 text-sm text-center mb-5">Help your classmates discover AttendX</p>
      <div className="glass-strong rounded-2xl p-4 flex items-center gap-3 mb-5">
        <div className="flex-1 min-w-0">
          <p className="text-white/40 text-xs mb-0.5">App URL</p>
          <p className="text-white text-sm font-mono truncate">{APP_URL}</p>
        </div>
        <CopyButton
          textToCopy={APP_URL}
          onCopy={() => {
            haptics.success();
            sounds.playSuccess();
            toast.success("Link copied to clipboard!");
          }}
        />
      </div>
      <div className="glass-strong rounded-2xl p-5 flex flex-col items-center gap-4 mb-5">
        <p className="text-white/50 text-xs uppercase tracking-widest">Scan to open</p>
        <div className="rounded-2xl overflow-hidden bg-white p-3">
          <QRCodeSVG id="share-qr-svg" value={APP_URL} size={160} fgColor="#7c3aed" bgColor="#ffffff" level="M" />
        </div>
        <DownloadButton onClick={downloadQR} label={qrDone ? "Downloaded!" : "Download QR"} className="text-sm" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {PLATFORMS.map((p, i) => (
          <motion.button key={p.name}
            initial={{ opacity: 0, scale: 0.7, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: i * 0.05, type: "spring", stiffness: 380, damping: 22 }}
            whileHover={{ scale: 1.1, boxShadow: `0 0 16px ${p.color}60` }} whileTap={{ scale: 0.9 }}
            onClick={() => openPlatform(p.url, p.name)}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl glass hover:bg-white/10 transition-all">
            <motion.span className="text-2xl" whileTap={{ rotate: 360 }} transition={{ duration: 0.4 }}>{p.emoji}</motion.span>
            <span className="text-white/70 text-xs font-medium text-center leading-tight">{p.name}</span>
          </motion.button>
        ))}
      </div>
    </BottomSheet>
  );
}

// ─── Creator Card ────────────────────────────────────────────────────────────

const APP_VERSION = "0.0.85";
const GITHUB_URL = "https://github.com/boobesh3112";

function CreatorCard({ animMode }: { animMode: AnimationMode }) {
  const [copied, setCopied] = useState(false);
  const angleRef = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const borderRef = useRef<HTMLDivElement>(null);
  const spinnerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (animMode === "off") {
      if (borderRef.current) borderRef.current.style.opacity = "0";
      cancelAnimationFrame(rafRef.current);
      return;
    }
    const speed = animMode === "high" ? 80 : 40;
    let last = performance.now();
    const loop = (now: number) => {
      const delta = now - last; last = now;
      angleRef.current = (angleRef.current + speed * (delta / 1000)) % 360;
      if (spinnerRef.current) spinnerRef.current.style.transform = `rotate(${angleRef.current}deg)`;
      if (borderRef.current) borderRef.current.style.opacity = animMode === "balanced" ? "0.55" : "0.85";
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [animMode]);

  const copyLink = () => {
    navigator.clipboard.writeText(GITHUB_URL).then(() => {
      setCopied(true); haptics.light(); sounds.playClick();
      toast.success("GitHub link copied!");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const copyVersion = () => {
    navigator.clipboard.writeText(APP_VERSION).then(() => {
      haptics.light(); sounds.playClick();
      toast.success(`Version ${APP_VERSION} copied!`);
    });
  };

  return (
    <div ref={cardRef} className="relative rounded-2xl overflow-hidden">
      <div ref={borderRef} aria-hidden="true"
        style={{ position: "absolute", inset: 0, borderRadius: "1rem", padding: "1.5px", pointerEvents: "none", zIndex: 1, overflow: "hidden", opacity: 0, WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude", transition: "opacity 0.4s" }}>
        <div ref={spinnerRef}
          style={{ position: "absolute", left: "-50%", top: "-50%", width: "200%", height: "200%", background: `conic-gradient(from 0deg, transparent 0%, transparent 20%, rgba(147,51,234,0.6) 35%, rgba(168,85,247,0.9) 45%, rgba(236,72,153,1) 50%, rgba(168,85,247,0.9) 55%, rgba(147,51,234,0.6) 65%, transparent 80%, transparent 100%)`, willChange: "transform" }} />
      </div>
      <div className="glass-strong rounded-2xl p-5 relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <AnimatedIcon icon={Sparkles} size={18} iconCls="text-white" anim="pulse" />
          </div>
          <div>
            <p className="text-white font-semibold">Built with Passion..❤️</p>
            <p className="text-white/50 text-xs">AttendX - ClassRep Attendance Manager</p>
          </div>
        </div>
        <div className="space-y-2 text-sm mb-4">
          <div className="flex justify-between items-center">
            <span className="text-white/60">Creator</span>
            <span className="text-white font-semibold">Boobesh J</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-white/60">Version</span>
            <div className="flex items-center gap-2">
              <span className="text-purple-400 font-mono font-semibold text-xs">v{APP_VERSION}</span>
              <CopyButton
                textToCopy={APP_VERSION}
                initialTooltip="Copy version"
                onCopy={() => {
                  haptics.light();
                  sounds.playClick();
                  toast.success(`Version ${APP_VERSION} copied!`);
                }}
              />
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-white/60">GitHub</span>
            <div className="flex items-center gap-2">
              <span className="text-white/70 text-xs font-mono truncate max-w-[140px]">boobesh3112</span>
              <CopyButton
                textToCopy={GITHUB_URL}
                initialTooltip="Copy GitHub URL"
                onCopy={() => {
                  haptics.light();
                  sounds.playClick();
                  toast.success("GitHub link copied!");
                }}
              />
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <motion.a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" whileTap={{ scale: 0.96 }}
            onClick={() => { sounds.playClick(); haptics.light(); }}
            className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all">
            <ExternalLink size={14} /> Open GitHub
          </motion.a>
        </div>
        {/* ✅ AttendX Animated Logo */}
<motion.div
  className="flex flex-col items-center gap-2 mt-5 py-4 glass rounded-2xl"
  initial={{ opacity: 0, scale: 0.9 }}
  animate={{ opacity: 1, scale: 1 }}
  transition={{ delay: 0.3, type: "spring" }}
>
  <motion.img
    src="/attendx-logo.gif"
    alt="AttendX Logo"
    className="w-20 h-20 rounded-2xl object-cover"
    style={{ boxShadow: "0 0 24px rgba(167,139,250,0.5)" }}
    animate={{
      boxShadow: [
        "0 0 16px rgba(167,139,250,0.4)",
        "0 0 32px rgba(236,72,153,0.6)",
        "0 0 16px rgba(167,139,250,0.4)",
      ],
    }}
    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
  />
  <p className="text-white/50 text-xs font-medium tracking-widest uppercase">
    AttendX
  </p>
</motion.div>
        <div className="mt-5 -mx-1">
          <SocialCards />
        </div>
      </div>
    </div>
  );
}

// ─── Login History Section ────────────────────────────────────────────────────

function LoginHistorySection() {
  const events = useLoginHistory();
  const [expanded, setExpanded] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const METHOD_ICONS: Record<string, React.ReactNode> = {
    password:    <Lock size={14} className="text-purple-400" />,
    pin:         <SmartphoneIcon size={14} className="text-blue-400" />,
    pattern:     <Activity size={14} className="text-teal-400" />,
    fingerprint: <Fingerprint size={14} className="text-green-400" />,
    face:        <Scan size={14} className="text-orange-400" />,
  };

  const DEVICE_ICONS: Record<string, React.ReactNode> = {
    mobile:  <SmartphoneIcon size={12} className="text-white/40" />,
    tablet:  <Tablet size={12} className="text-white/40" />,
    desktop: <Monitor size={12} className="text-white/40" />,
  };

  const visible = expanded ? events : events.slice(0, 3);

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return d.toLocaleDateString("en", { month: "short", day: "numeric" });
  };

  return (
    <div className="glass-strong rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History size={18} className="text-purple-400" />
          <p className="text-white font-medium">Login History</p>
        </div>
        {events.length > 0 && (
          <motion.button whileTap={{ scale: 0.95 }}
            onClick={() => setShowClearConfirm(true)}
            className="text-red-400/70 text-xs hover:text-red-400 transition-colors">
            Clear
          </motion.button>
        )}
      </div>

      {events.length === 0 ? (
        <p className="text-white/30 text-sm text-center py-3">No login history yet.</p>
      ) : (
        <div className="space-y-2">
          {visible.map((ev) => (
            <motion.div key={ev.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex items-start gap-3 p-3 rounded-xl transition-all ${
                ev.isActive
                  ? "bg-purple-500/15 border border-purple-500/30"
                  : "bg-white/5"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                {METHOD_ICONS[ev.method] ?? <Key size={14} className="text-white/50" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-white text-sm font-medium capitalize">{ev.method} login</p>
                  {ev.isActive && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-500/20 text-green-400">
                      Active
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {DEVICE_ICONS[ev.device]}
                  <span className="text-white/40 text-xs">{ev.device} · {ev.browser}</span>
                  <span className="text-white/25 text-xs">·</span>
                  <span className="text-white/40 text-xs">{sessionDuration(ev)}</span>
                </div>
              </div>
              <p className="text-white/30 text-xs flex-shrink-0">{formatTime(ev.timestamp)}</p>
            </motion.div>
          ))}

          {events.length > 3 && (
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={() => setExpanded(!expanded)}
              className="w-full py-2 text-purple-400 text-xs font-medium flex items-center justify-center gap-1 hover:text-purple-300 transition-colors">
              <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
                <ChevronDown size={14} />
              </motion.div>
              {expanded ? "Show less" : `Show ${events.length - 3} more`}
            </motion.button>
          )}
        </div>
      )}

      {/* Clear confirm */}
      <AnimatePresence>
        {showClearConfirm && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
            className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 space-y-2">
            <p className="text-white text-sm">Clear all login history?</p>
            <div className="flex gap-2">
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => { loginHistory.clear(); setShowClearConfirm(false); toast.success("Login history cleared"); haptics.light(); sounds.playClick(); }}
                className="flex-1 py-2 bg-red-500/80 text-white rounded-lg text-xs font-semibold">
                Clear All
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 glass text-white/70 rounded-lg text-xs">
                Cancel
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Backup Reminder Section ──────────────────────────────────────────────────

function BackupReminderSection() {
  const [settings, setSettings] = useState(getBackupReminderSettings);
  const overdue = isBackupOverdue();

  const update = (patch: Partial<typeof settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    setBackupReminderSettings(patch);
  };

  const INTERVALS = [
    { key: "daily",   label: "Daily" },
    { key: "weekly",  label: "Weekly" },
    { key: "monthly", label: "Monthly" },
    { key: "never",   label: "Never" },
  ] as const;

  const lastBackup = settings.lastBackupAt
    ? new Date(settings.lastBackupAt).toLocaleDateString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="glass-strong rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <AlarmClock size={18} className={overdue ? "text-orange-400" : "text-white/70"} />
        <p className="text-white font-medium">Backup Reminder</p>
        {overdue && (
          <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400">
            Overdue
          </span>
        )}
      </div>

      {lastBackup && (
        <p className="text-white/40 text-xs">Last backup: {lastBackup}</p>
      )}

      {overdue && (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 space-y-2">
          <p className="text-orange-300 text-sm font-medium">Time to back up your data!</p>
          <div className="flex gap-2">
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => { dismissBackupReminder(); setSettings(getBackupReminderSettings()); sounds.playClick(); haptics.light(); toast.success("Reminder dismissed"); }}
              className="flex-1 py-1.5 glass text-white/60 rounded-lg text-xs">
              Dismiss
            </motion.button>
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => { snoozeBackupReminder(24); setSettings(getBackupReminderSettings()); sounds.playClick(); haptics.light(); toast.success("Snoozed 24 hours"); }}
              className="flex-1 py-1.5 bg-orange-500/70 text-white rounded-lg text-xs font-medium">
              Snooze 24h
            </motion.button>
          </div>
        </motion.div>
      )}

      <div>
        <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Reminder Interval</p>
        <div className="grid grid-cols-4 gap-2">
          {INTERVALS.map(({ key, label }) => (
            <motion.button key={key} whileTap={{ scale: 0.95 }}
              onClick={() => { update({ interval: key, dismissed: false }); sounds.playClick(); haptics.light(); }}
              className={`py-2 rounded-xl text-xs font-medium transition-all ${settings.interval === key ? "bg-purple-600 text-white" : "glass text-white/60 hover:bg-white/10"}`}>
              {label}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Backup History Section ───────────────────────────────────────────────────

function BackupHistorySection() {
  const records = useBackupHistory();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const visible = expanded ? records : records.slice(0, 5);

  const handleRename = (id: string) => {
    if (!renameVal.trim()) return;
    backupHistory.rename(id, renameVal.trim());
    setRenaming(null);
    sounds.playClick(); haptics.light();
    toast.success("Backup renamed");
  };

  const handleDelete = (id: string) => {
    backupHistory.delete(id);
    sounds.playClick(); haptics.light();
    toast.success("Backup record deleted");
  };

  const handleDownload = (record: BackupRecord) => {
    if (!record.data) { toast.error("Backup data not available for download"); return; }
    try {
      const blob = new Blob([atob(record.data)], { type: "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${record.name}.atbx`;
      a.click();
      URL.revokeObjectURL(url);
      sounds.playSuccess(); haptics.success();
      toast.success("Backup downloaded");
    } catch { toast.error("Download failed"); }
  };

  return (
    <div className="glass-strong rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Archive size={18} className="text-blue-400" />
          <p className="text-white font-medium">Backup History</p>
          {records.length > 0 && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">
              {records.length}
            </span>
          )}
        </div>
        {records.length > 0 && (
          <motion.button whileTap={{ scale: 0.95 }}
            onClick={() => setShowClearConfirm(true)}
            className="text-red-400/70 text-xs hover:text-red-400 transition-colors">
            Clear All
          </motion.button>
        )}
      </div>

      {records.length === 0 ? (
        <p className="text-white/30 text-sm text-center py-3">No backups recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {visible.map((record, i) => {
            const isLatest = i === 0;
            const isRenaming = renaming === record.id;
            return (
              <motion.div key={record.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`rounded-xl p-3 transition-all ${
                  isLatest
                    ? "bg-green-500/10 border border-green-500/25"
                    : "bg-white/5"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: isLatest ? "rgba(74,222,128,0.15)" : "rgba(255,255,255,0.08)" }}>
                    <Archive size={16} className={isLatest ? "text-green-400" : "text-white/50"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    {isRenaming ? (
                      <div className="flex gap-2">
                        <input
                          value={renameVal}
                          onChange={e => setRenameVal(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") handleRename(record.id); if (e.key === "Escape") setRenaming(null); }}
                          autoFocus
                          className="flex-1 bg-white/10 text-white text-sm rounded-lg px-2 py-1 outline-none border border-purple-500/50 min-w-0"
                        />
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => handleRename(record.id)}
                          className="p-1.5 bg-purple-500/80 rounded-lg">
                          <Check size={13} className="text-white" />
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setRenaming(null)}
                          className="p-1.5 glass rounded-lg">
                          <X size={13} className="text-white/60" />
                        </motion.button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="text-white text-sm font-medium truncate">{record.name}</p>
                        {isLatest && <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400 flex-shrink-0">Latest</span>}
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full capitalize ${
                        record.type === "manual"
                          ? "bg-purple-500/20 text-purple-400"
                          : "bg-blue-500/20 text-blue-400"
                      }`}>{record.type}</span>
                      <span className="text-white/30 text-xs">{formatBytes(record.sizeBytes)}</span>
                      <span className="text-white/30 text-xs">v{record.version}</span>
                    </div>
                    <p className="text-white/25 text-xs mt-0.5">
                      {new Date(record.createdAt).toLocaleDateString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>

                {!isRenaming && (
                  <div className="flex gap-2 mt-2" onClick={e => e.stopPropagation()}>
                    <motion.button whileTap={{ scale: 0.9 }}
                      onClick={() => { setRenaming(record.id); setRenameVal(record.name); }}
                      className="flex-1 py-1.5 glass rounded-lg text-white/50 hover:text-white text-xs flex items-center justify-center gap-1.5 hover:bg-white/10 transition-all">
                      <Pencil size={11} /> Rename
                    </motion.button>
                    {record.data && (
                      <motion.button whileTap={{ scale: 0.9 }}
                        onClick={() => handleDownload(record)}
                        className="flex-1 py-1.5 glass rounded-lg text-blue-400/70 hover:text-blue-400 text-xs flex items-center justify-center gap-1.5 hover:bg-white/10 transition-all">
                        <Download size={11} /> Download
                      </motion.button>
                    )}
                    <motion.button whileTap={{ scale: 0.9 }}
                      onClick={() => handleDelete(record.id)}
                      className="py-1.5 px-3 glass rounded-lg text-red-400/60 hover:text-red-400 text-xs hover:bg-red-500/10 transition-all">
                      <Trash2 size={11} />
                    </motion.button>
                  </div>
                )}
              </motion.div>
            );
          })}

          {records.length > 5 && (
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={() => setExpanded(!expanded)}
              className="w-full py-2 text-purple-400 text-xs font-medium flex items-center justify-center gap-1 hover:text-purple-300">
              <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
                <ChevronDown size={14} />
              </motion.div>
              {expanded ? "Show less" : `Show ${records.length - 5} more`}
            </motion.button>
          )}
        </div>
      )}

      <AnimatePresence>
        {showClearConfirm && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
            className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 space-y-2">
            <p className="text-white text-sm">Delete all backup history records?</p>
            <div className="flex gap-2">
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => { backupHistory.clear(); setShowClearConfirm(false); toast.success("Backup history cleared"); haptics.light(); sounds.playClick(); }}
                className="flex-1 py-2 bg-red-500/80 text-white rounded-lg text-xs font-semibold">
                Clear All
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 glass text-white/70 rounded-lg text-xs">
                Cancel
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Shake Gestures Section ───────────────────────────────────────────────────

function ShakeGesturesSection() {
  const { settings, update } = useShakeSettings();
  const [permRequesting, setPermRequesting] = useState(false);

  const ALL_ACTIONS: ShakeAction[] = [
    "refresh_dashboard", "open_ai_assistant", "quick_attendance",
    "backup_data", "undo_last", "open_notifications",
    "open_timetable", "toggle_theme", "mark_attendance", "none",
  ];

  const SENSITIVITIES: { key: ShakeSensitivity; label: string; desc: string }[] = [
    { key: "low",    label: "Low",    desc: "Strong shake" },
    { key: "medium", label: "Medium", desc: "Normal shake" },
    { key: "high",   label: "High",   desc: "Light shake" },
  ];

  const COOLDOWNS: { ms: number; label: string }[] = [
    { ms: 1000, label: "1s" },
    { ms: 2000, label: "2s" },
    { ms: 3000, label: "3s" },
    { ms: 5000, label: "5s" },
  ];

  const handleToggle = async () => {
    if (!settings.enabled) {
      setPermRequesting(true);
      const granted = await requestMotionPermission();
      setPermRequesting(false);
      if (!granted) {
        toast.error("Motion sensor permission denied.");
        haptics.error(); sounds.playError();
        return;
      }
    }
    update({ enabled: !settings.enabled });
    sounds.playClick(); haptics.light();
    toast.success(settings.enabled ? "Shake gestures disabled" : "Shake gestures enabled");
  };

  return (
    <div className="glass-strong rounded-2xl p-5 space-y-5">
      {/* Header + toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RefreshCw size={18} className="text-purple-400" />
          <div>
            <p className="text-white font-medium">Shake Gestures</p>
            <p className="text-white/40 text-xs">Accelerometer-based actions</p>
          </div>
        </div>
        <motion.button whileTap={{ scale: 0.95 }} onClick={handleToggle} disabled={permRequesting}
          className={`w-14 h-8 rounded-full transition-colors duration-300 relative disabled:opacity-50 ${settings.enabled ? "bg-purple-500" : "bg-white/20"}`}>
          {permRequesting
            ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 m-auto w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
            : <motion.div animate={{ x: settings.enabled ? 26 : 2 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md" />}
        </motion.button>
      </div>

      <AnimatePresence>
        {settings.enabled && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">

            {/* Action */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Shake Action</p>
              <div className="grid grid-cols-2 gap-2">
                {ALL_ACTIONS.map(action => (
                  <motion.button key={action} whileTap={{ scale: 0.95 }}
                    onClick={() => { update({ action }); sounds.playClick(); haptics.light(); }}
                    className={`p-2.5 rounded-xl text-left transition-all flex items-center gap-2 ${
                      settings.action === action
                        ? "bg-purple-600/80 text-white"
                        : "glass text-white/60 hover:bg-white/10"
                    }`}>
                    <span className="text-sm">{ACTION_EMOJIS[action]}</span>
                    <span className="text-xs font-medium leading-tight">{ACTION_LABELS[action]}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Sensitivity */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Sensitivity</p>
              <div className="grid grid-cols-3 gap-2">
                {SENSITIVITIES.map(({ key, label, desc }) => (
                  <motion.button key={key} whileTap={{ scale: 0.95 }}
                    onClick={() => { update({ sensitivity: key }); sounds.playClick(); haptics.light(); }}
                    className={`p-2.5 rounded-xl text-center transition-all ${
                      settings.sensitivity === key
                        ? "bg-purple-600/80 text-white"
                        : "glass text-white/60 hover:bg-white/10"
                    }`}>
                    <p className="text-xs font-semibold">{label}</p>
                    <p className="text-white/40 text-[10px] mt-0.5">{desc}</p>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Feedback toggles */}
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => { update({ vibration: !settings.vibration }); sounds.playClick(); haptics.light(); }}
                className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm transition-all ${
                  settings.vibration ? "bg-purple-600/70 text-white" : "glass text-white/50"
                }`}>
                <VibrateIcon size={15} />
                <span className="text-xs font-medium">Vibration</span>
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => { update({ sound: !settings.sound }); sounds.playClick(); haptics.light(); }}
                className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm transition-all ${
                  settings.sound ? "bg-purple-600/70 text-white" : "glass text-white/50"
                }`}>
                <Volume2 size={15} />
                <span className="text-xs font-medium">Sound</span>
              </motion.button>
            </div>

            {/* Cooldown */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Cooldown</p>
              <div className="grid grid-cols-4 gap-2">
                {COOLDOWNS.map(({ ms, label }) => (
                  <motion.button key={ms} whileTap={{ scale: 0.95 }}
                    onClick={() => { update({ cooldownMs: ms }); sounds.playClick(); haptics.light(); }}
                    className={`py-2 rounded-xl text-xs font-medium transition-all ${
                      settings.cooldownMs === ms ? "bg-purple-600/80 text-white" : "glass text-white/60 hover:bg-white/10"
                    }`}>
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
