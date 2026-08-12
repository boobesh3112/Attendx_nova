import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X, Terminal, Cpu, Globe, Database, Trash2, RefreshCw,
  HardDrive, Wifi, WifiOff, Activity, Info, Shield, Eye, EyeOff,
  Download, AlertTriangle, ChevronRight, ChevronDown, KeyRound
} from "lucide-react";
import { themeSystem } from "../utils/themeSystem";
import { effectiveAnimLevel } from "../utils/animationMode";
import { checkEnvironmentHealth, SystemHealthReport } from "../utils/envHealth";

const PASSCODE = "12063112";
const INACTIVITY_LOCK_MS = 3 * 60 * 1000; // 3 minutes

// ── FPS Monitor ───────────────────────────────────────────────────────────────
function useFPS() {
  const [fps, setFPS] = useState(0);
  const frameRef = useRef<number>();
  const lastRef = useRef(performance.now());
  const countRef = useRef(0);

  useEffect(() => {
    const loop = (now: number) => {
      countRef.current++;
      if (now - lastRef.current >= 1000) {
        setFPS(countRef.current);
        countRef.current = 0;
        lastRef.current = now;
      }
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, []);

  return fps;
}

// ── Storage size ──────────────────────────────────────────────────────────────
function getStorageSize(): { total: number; entries: { key: string; sizeKB: number }[] } {
  const entries: { key: string; sizeKB: number }[] = [];
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      const val = localStorage.getItem(key) || "";
      const sizeKB = (key.length + val.length) * 2 / 1024;
      entries.push({ key, sizeKB: Math.round(sizeKB * 100) / 100 });
      total += sizeKB;
    }
  } catch {}
  return { total: Math.round(total * 100) / 100, entries: entries.sort((a, b) => b.sizeKB - a.sizeKB) };
}

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)" }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-all"
      >
        <div className="flex items-center gap-2">
          <Icon size={15} className="text-purple-400" />
          <span className="text-white/80 text-sm font-semibold">{title}</span>
        </div>
        {open ? <ChevronDown size={14} className="text-white/40" /> : <ChevronRight size={14} className="text-white/40" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, value, mono = false, color }: { label: string; value: string | number; mono?: boolean; color?: string }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-white/5">
      <span className="text-white/40 text-xs">{label}</span>
      <span
        className={`text-xs font-medium ${mono ? "font-mono" : ""}`}
        style={{ color: color || "rgba(255,255,255,0.8)" }}
      >
        {String(value)}
      </span>
    </div>
  );
}

// ── Passcode screen ───────────────────────────────────────────────────────────
function PasscodeScreen({ onUnlock }: { onUnlock: () => void }) {
  const [input, setInput] = useState("");
  const [shake, setShake] = useState(false);
  const [showInput, setShowInput] = useState(false);

  const handleDigit = (d: string) => {
    const next = input + d;
    setInput(next);
    if (next.length === PASSCODE.length) {
      if (next === PASSCODE) {
        onUnlock();
      } else {
        setShake(true);
        setTimeout(() => { setShake(false); setInput(""); }, 800);
      }
    }
  };

  const handleDelete = () => setInput(prev => prev.slice(0, -1));

  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
      <div className="text-center">
        <div className="w-16 h-16 bg-purple-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Shield size={32} className="text-purple-400" />
        </div>
        <p className="text-white font-bold text-lg">Developer Console</p>
        <p className="text-white/40 text-sm mt-1">Enter passcode to continue</p>
      </div>

      {/* Dots */}
      <motion.div
        animate={shake ? { x: [-8, 8, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="flex gap-3"
      >
        {Array.from({ length: PASSCODE.length }, (_, i) => (
          <div
            key={i}
            className="w-3 h-3 rounded-full transition-all"
            style={{
              background: i < input.length
                ? (shake ? "#f87171" : "#a78bfa")
                : "rgba(255,255,255,0.15)",
              transform: i < input.length ? "scale(1.2)" : "scale(1)",
            }}
          />
        ))}
      </motion.div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
        {["1","2","3","4","5","6","7","8","9","",  "0","⌫"].map((d, i) => (
          <motion.button
            key={i}
            whileTap={{ scale: 0.92 }}
            onClick={() => d === "⌫" ? handleDelete() : d ? handleDigit(d) : undefined}
            disabled={!d}
            className={`h-14 rounded-2xl text-white font-semibold text-xl transition-all ${
              d ? "glass hover:bg-white/15 active:bg-white/20" : "opacity-0 pointer-events-none"
            }`}
          >
            {d}
          </motion.button>
        ))}
      </div>

      <button onClick={() => setShowInput(o => !o)} className="text-white/30 text-xs flex items-center gap-1">
        {showInput ? <EyeOff size={12} /> : <Eye size={12} />}
        {showInput ? "Hide" : "Type"} passcode
      </button>
      {showInput && (
        <input
          type="text"
          value={input}
          onChange={e => {
            const v = e.target.value.replace(/\D/g, "").slice(0, PASSCODE.length);
            setInput(v);
            if (v === PASSCODE) onUnlock();
          }}
          className="w-full max-w-xs px-4 py-3 glass rounded-xl text-white text-center tracking-widest font-mono focus:outline-none focus:ring-2 focus:ring-purple-400/50"
          placeholder="Enter passcode"
          autoFocus
        />
      )}
    </div>
  );
}

// ── Main Console ──────────────────────────────────────────────────────────────
function ConsoleContent() {
  const fps = useFPS();
  const [storageData, setStorageData] = useState(() => getStorageSize());
  const [lsFilter, setLsFilter] = useState("");
  const [showValues, setShowValues] = useState(false);
  const [envReport, setEnvReport] = useState<SystemHealthReport | null>(null);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [logs] = useState<string[]>(() => {
    // Capture recent console activity if available
    return [`[${new Date().toLocaleTimeString()}] Developer Console opened`];
  });

  const ua = navigator.userAgent;
  const isOnline = navigator.onLine;

  useEffect(() => {
    checkEnvironmentHealth().then(setEnvReport);
  }, []);

  const refreshStorage = () => setStorageData(getStorageSize());

  const exportLogs = () => {
    const data = JSON.stringify({
      timestamp: new Date().toISOString(),
      storage: storageData,
      userAgent: ua,
      theme: themeSystem.getTheme(),
      animLevel: effectiveAnimLevel(),
      online: isOnline,
    }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendx-debug-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearKey = (key: string) => {
    if (confirm(`Delete localStorage key: "${key}"?`)) {
      localStorage.removeItem(key);
      refreshStorage();
    }
  };

  const filteredEntries = useMemo(
    () => storageData.entries.filter(e => e.key.toLowerCase().includes(lsFilter.toLowerCase())),
    [storageData, lsFilter]
  );

  // Browser detection
  const browser = useMemo(() => {
    if (ua.includes("Firefox")) return "Firefox";
    if (ua.includes("Edg")) return "Edge";
    if (ua.includes("OPR") || ua.includes("Opera")) return "Opera";
    if (ua.includes("Safari") && !ua.includes("Chrome")) return "Safari";
    if (ua.includes("Chrome")) return "Chrome";
    return "Unknown";
  }, [ua]);

  const device = useMemo(() => {
    if (/tablet|ipad/i.test(ua)) return "Tablet";
    if (/mobile|android|iphone/i.test(ua)) return "Mobile";
    return "Desktop";
  }, [ua]);

  const fpsColor = fps >= 50 ? "#4ade80" : fps >= 30 ? "#facc15" : "#f87171";

  return (
    <div className="space-y-3 overflow-y-auto max-h-full p-4 pb-8">
      {/* FPS + Network badges */}
      <div className="flex gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono" style={{ background: `${fpsColor}20`, color: fpsColor, border: `1px solid ${fpsColor}40` }}>
          <Activity size={12} />
          {fps} FPS
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs ${isOnline ? "text-green-400 bg-green-400/10 border border-green-400/30" : "text-red-400 bg-red-400/10 border border-red-400/30"}`}>
          {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
          {isOnline ? "Online" : "Offline"}
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-purple-400 bg-purple-400/10 border border-purple-400/30">
          <HardDrive size={12} />
          {storageData.total} KB
        </div>
      </div>

      {/* App Info */}
      <Section title="App Info" icon={Info}>
        <Row label="Version" value="2.0.0" />
        <Row label="Theme" value={themeSystem.getTheme()} />
        <Row label="Animation" value={effectiveAnimLevel()} />
        <Row label="Platform" value={device} />
        <Row label="Browser" value={browser} />
        <Row label="Build" value="Production" />
      </Section>

      {/* API Keys & Environment Variables */}
      <Section title={`API Keys & Environment (${envReport?.healthy === false ? "⚠️ Missing Keys" : "Healthy"})`} icon={KeyRound}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-white/50 text-xs">Runtime Environment Keys</span>
          <button
            type="button"
            onClick={() => setShowApiKeys((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1 glass rounded-lg text-white/80 hover:text-white text-[11px] font-medium transition-all"
          >
            {showApiKeys ? <EyeOff size={12} /> : <Eye size={12} />}
            <span>{showApiKeys ? "Mask Values" : "Show Values"}</span>
          </button>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {envReport?.vars.map((v) => {
            const rawVal = v.value || "";
            const displayVal = showApiKeys
              ? rawVal || "(Unset)"
              : v.defined
              ? rawVal
                ? `${rawVal.slice(0, 6)}...${rawVal.slice(-4)}`
                : "(Configured)"
              : "(Unset)";

            return (
              <div key={v.name} className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-white/90 font-mono text-xs font-semibold truncate">{v.name}</span>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/10 text-white/60 font-mono">
                      {v.scope}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                      v.defined
                        ? "bg-green-500/20 text-green-300 border border-green-500/30"
                        : v.required
                        ? "bg-red-500/20 text-red-300 border border-red-500/30 animate-pulse"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {v.defined ? "Configured" : v.required ? "Missing Required" : "Optional Unset"}
                  </span>
                </div>

                <div className="font-mono text-[11px] text-purple-300/80 bg-black/40 p-2 rounded-lg break-all select-all border border-white/5">
                  {displayVal}
                </div>
              </div>
            );
          })}

          {!envReport && (
            <p className="text-white/40 text-xs py-2 text-center">Checking environment variables...</p>
          )}
        </div>
      </Section>

      {/* Device / Browser Info */}
      <Section title="Device & Browser" icon={Cpu}>
        <Row label="Screen" value={`${window.screen.width}×${window.screen.height}`} />
        <Row label="Viewport" value={`${window.innerWidth}×${window.innerHeight}`} />
        <Row label="DPR" value={window.devicePixelRatio} />
        <Row label="Touch" value={"ontouchstart" in window ? "Yes" : "No"} />
        <Row label="Cores" value={navigator.hardwareConcurrency || "?"} />
        <Row label="Memory" value={`${(navigator as any).deviceMemory || "?"}GB`} />
        <Row label="Language" value={navigator.language} />
        <Row label="Cookies" value={navigator.cookieEnabled ? "Enabled" : "Disabled"} />
      </Section>

      {/* Network */}
      <Section title="Network" icon={Globe}>
        <Row label="Status" value={isOnline ? "Online" : "Offline"} color={isOnline ? "#4ade80" : "#f87171"} />
        <Row label="Type" value={(navigator as any).connection?.effectiveType || "Unknown"} />
        <Row label="Downlink" value={`${(navigator as any).connection?.downlink || "?"}Mbps`} />
      </Section>

      {/* FPS Monitor */}
      <Section title="Performance" icon={Activity}>
        <Row label="FPS" value={fps} color={fpsColor} />
        <Row label="Memory" value={(performance as any).memory ? `${Math.round((performance as any).memory.usedJSHeapSize / 1048576)}MB used` : "N/A"} />
      </Section>

      {/* LocalStorage Viewer */}
      <Section title={`LocalStorage (${storageData.total}KB)`} icon={Database}>
        <div className="flex gap-2 mb-3">
          <input
            value={lsFilter}
            onChange={e => setLsFilter(e.target.value)}
            placeholder="Filter keys..."
            className="flex-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:ring-1 focus:ring-purple-400/50"
          />
          <button onClick={refreshStorage} className="glass px-2 py-1.5 rounded-lg text-white/60 hover:text-white transition-all">
            <RefreshCw size={12} />
          </button>
          <button onClick={() => setShowValues(o => !o)} className="glass px-2 py-1.5 rounded-lg text-white/60 hover:text-white transition-all">
            {showValues ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {filteredEntries.map(entry => (
            <div key={entry.key} className="flex items-center gap-2 py-1.5 border-b border-white/5">
              <div className="flex-1 min-w-0">
                <p className="text-white/70 text-[11px] font-mono truncate">{entry.key}</p>
                {showValues && (
                  <p className="text-white/30 text-[10px] font-mono truncate">
                    {localStorage.getItem(entry.key)?.slice(0, 80) || ""}
                  </p>
                )}
              </div>
              <span className="text-white/30 text-[10px] flex-shrink-0">{entry.sizeKB}KB</span>
              <button onClick={() => clearKey(entry.key)} className="text-red-400/60 hover:text-red-400 transition-all flex-shrink-0">
                <Trash2 size={11} />
              </button>
            </div>
          ))}
          {filteredEntries.length === 0 && (
            <p className="text-white/20 text-xs text-center py-4">No matching keys</p>
          )}
        </div>
      </Section>

      {/* Danger zone */}
      <Section title="Danger Zone" icon={AlertTriangle}>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              if (confirm("Clear all AttendX localStorage data? This cannot be undone.")) {
                const keysToRemove = [];
                for (let i = 0; i < localStorage.length; i++) {
                  const k = localStorage.key(i);
                  if (k?.startsWith("attendx_")) keysToRemove.push(k);
                }
                keysToRemove.forEach(k => localStorage.removeItem(k));
                refreshStorage();
              }
            }}
            className="px-3 py-2 rounded-xl text-red-400 border border-red-400/30 hover:bg-red-400/10 transition-all text-xs font-medium"
          >
            Clear attendx_ keys
          </button>
          <button
            onClick={() => {
              if (confirm("Hard reload? Unsaved data may be lost.")) window.location.reload();
            }}
            className="px-3 py-2 rounded-xl text-yellow-400 border border-yellow-400/30 hover:bg-yellow-400/10 transition-all text-xs font-medium"
          >
            Force Reload
          </button>
        </div>
      </Section>

      {/* Export */}
      <button
        onClick={exportLogs}
        className="w-full flex items-center justify-center gap-2 py-3 glass rounded-xl text-white/60 text-sm hover:bg-white/10 transition-all"
      >
        <Download size={16} />
        Export Debug Logs
      </button>
    </div>
  );
}

// ── Exported hook: DevConsoleProvider ─────────────────────────────────────────

let globalOpen: ((v: boolean) => void) | null = null;

export function openDevConsole() {
  globalOpen?.(true);
}

export function DevConsole() {
  const [visible, setVisible] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout>>();

  // Register global opener and custom event
  useEffect(() => {
    globalOpen = (v: boolean) => {
      setVisible(v);
      if (v) setUnlocked(false); // Default to locked PIN screen
    };
    const handleOpen = (e: Event) => {
      const customEvt = e as CustomEvent<{ unlocked?: boolean }>;
      setVisible(true);
      if (customEvt.detail?.unlocked === true) {
        setUnlocked(true);
      } else {
        setUnlocked(false); // Default to locked passcode PIN screen
      }
    };
    window.addEventListener("open-dev-console", handleOpen);
    return () => {
      globalOpen = null;
      window.removeEventListener("open-dev-console", handleOpen);
    };
  }, []);

  // Keyboard shortcut: Ctrl+Shift+D or Cmd+Shift+D
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "D") {
        e.preventDefault();
        setVisible(v => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Inactivity auto-lock
  const resetInactivity = useCallback(() => {
    clearTimeout(inactivityTimer.current);
    if (visible && unlocked) {
      inactivityTimer.current = setTimeout(() => {
        setUnlocked(false);
      }, INACTIVITY_LOCK_MS);
    }
  }, [visible, unlocked]);

  useEffect(() => {
    resetInactivity();
    return () => clearTimeout(inactivityTimer.current);
  }, [resetInactivity]);

  const close = () => {
    setVisible(false);
    setUnlocked(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-end sm:items-center justify-center p-4"
          onClick={e => { if (e.target === e.currentTarget) close(); }}
        >
          <motion.div
            initial={{ y: 60, scale: 0.95 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 60, scale: 0.95 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            onPointerMove={resetInactivity}
            className="w-full max-w-md h-[85vh] flex flex-col rounded-3xl overflow-hidden"
            style={{
              background: "rgba(10,8,20,0.95)",
              border: "1px solid rgba(167,139,250,0.25)",
              boxShadow: "0 0 60px rgba(167,139,250,0.15)",
            }}
          >
            {/* Title bar */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Terminal size={18} className="text-purple-400" />
                <span className="text-white font-bold">Dev Console</span>
                {unlocked && (
                  <span className="text-green-400 text-xs px-2 py-0.5 bg-green-400/10 rounded-full border border-green-400/20">
                    Unlocked
                  </span>
                )}
              </div>
              <button onClick={close} className="glass p-1.5 rounded-lg text-white/50 hover:text-white/80 transition-all">
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-hidden" onPointerMove={resetInactivity}>
              {unlocked ? (
                <ConsoleContent />
              ) : (
                <PasscodeScreen onUnlock={() => setUnlocked(true)} />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
