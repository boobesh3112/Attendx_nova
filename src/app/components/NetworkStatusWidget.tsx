import { useState, useEffect, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Wifi, WifiOff, RefreshCw, X, Zap } from "lucide-react";
import { AnimatedIcon } from "./AnimatedIcon";

type NetworkState = "online" | "offline" | "syncing" | "poor";

function useOnlineStatus() {
  return useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
      };
    },
    () => navigator.onLine,
    () => true
  );
}

function getConnectionQuality(): "good" | "poor" {
  const conn = (navigator as any).connection;
  if (!conn) return "good";
  const { effectiveType, downlink, rtt } = conn;
  if (effectiveType === "slow-2g" || effectiveType === "2g" || downlink < 0.5 || rtt > 600) {
    return "poor";
  }
  return "good";
}

function measurePing(): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const img = new Image();
    img.onload = img.onerror = () => {
      const ping = Date.now() - start;
      resolve(ping);
    };
    img.src = `https://www.google.com/favicon.ico?${Date.now()}`;
  });
}

async function getIPAddress(): Promise<string> {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json();
    return data.ip || "N/A";
  } catch {
    return "N/A";
  }
}

export function NetworkStatusWidget() {
  const isOnline = useOnlineStatus();
  const [state, setState] = useState<NetworkState>(isOnline ? "online" : "offline");
  const [showDetails, setShowDetails] = useState(false);
  const [ping, setPing] = useState<number | null>(null);
  const [ip, setIp] = useState<string>("Loading...");
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setState("offline");
      return;
    }

    const quality = getConnectionQuality();
    setState(quality === "poor" ? "poor" : "online");

    // Simulate sync on reconnection
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 2000);
  }, [isOnline]);

  useEffect(() => {
    if (showDetails && isOnline) {
      measurePing().then(setPing);
      getIPAddress().then(setIp);
    }
  }, [showDetails, isOnline]);

  const displayState = isSyncing ? "syncing" : state;

  const configs = {
    online: {
      icon: Wifi,
      label: "Online",
      dotClass: "bg-green-400",
      iconClass: "text-green-400",
      animation: "pulse" as const,
    },
    offline: {
      icon: WifiOff,
      label: "Offline",
      dotClass: "bg-red-400",
      iconClass: "text-red-400",
      animation: "shake" as const,
    },
    syncing: {
      icon: RefreshCw,
      label: "Syncing",
      dotClass: "bg-blue-400",
      iconClass: "text-blue-400",
      animation: "spin" as const,
    },
    poor: {
      icon: Zap,
      label: "Weak",
      dotClass: "bg-orange-400",
      iconClass: "text-orange-400",
      animation: "signal" as const,
    },
  };

  const config = configs[displayState];

  return (
    <>
      {/* Status Button */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowDetails(true)}
        className="flex items-center gap-2 glass px-3 py-1.5 rounded-xl hover:bg-white/10 transition-all"
      >
        <motion.div
          animate={{
            scale: displayState === "offline" ? [1, 1.2, 1] : [1, 1.15, 1],
          }}
          transition={{
            duration: displayState === "offline" ? 0.8 : 2,
            repeat: Infinity,
          }}
          className={`w-2 h-2 rounded-full ${config.dotClass}`}
        />
        <span className="text-white/80 text-sm font-medium">{config.label}</span>
      </motion.button>

      {/* Details Modal */}
      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDetails(false)}
            className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-3xl p-6 max-w-sm w-full relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white">Network Status</h2>
                  <button
                    onClick={() => setShowDetails(false)}
                    className="glass p-2 rounded-xl text-white hover:bg-white/20 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Status Icon */}
                <div className="flex flex-col items-center mb-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full flex items-center justify-center mb-3">
                    <AnimatedIcon
                      icon={config.icon}
                      size={36}
                      iconCls={config.iconClass}
                      anim={config.animation}
                    />
                  </div>
                  <p className={`text-lg font-semibold ${config.iconClass}`}>{config.label}</p>
                </div>

                {/* Details */}
                <div className="space-y-3 glass rounded-2xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-white/60 text-sm">Status</span>
                    <span className="text-white font-medium">
                      {isOnline ? "Connected" : "Disconnected"}
                    </span>
                  </div>

                  {isOnline && (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-white/60 text-sm">Ping</span>
                        <span className="text-white font-medium">
                          {ping !== null ? `${ping}ms` : "Measuring..."}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-white/60 text-sm">IP Address</span>
                        <span className="text-white font-mono text-sm">{ip}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-white/60 text-sm">Connection Type</span>
                        <span className="text-white font-medium">
                          {(navigator as any).connection?.effectiveType?.toUpperCase() || "N/A"}
                        </span>
                      </div>

                      {(navigator as any).connection?.downlink && (
                        <div className="flex justify-between items-center">
                          <span className="text-white/60 text-sm">Speed</span>
                          <span className="text-white font-medium">
                            {(navigator as any).connection.downlink} Mbps
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Close Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowDetails(false)}
                  className="w-full mt-6 py-3 bg-white text-purple-600 rounded-xl font-semibold"
                >
                  Close
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
