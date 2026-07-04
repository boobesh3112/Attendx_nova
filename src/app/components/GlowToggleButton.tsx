import { motion } from "motion/react";
import { useRef, useEffect, useState } from "react";
import { animationMode } from "../utils/animationMode";

interface GlowToggleButtonProps {
  children: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

export function GlowToggleButton({ children, isActive, onClick }: GlowToggleButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [animMode, setAnimMode] = useState(animationMode.mode);

  useEffect(() => {
    const unsubscribe = animationMode.subscribe((mode) => setAnimMode(mode));
    return unsubscribe;
  }, []);

  const shouldAnimate = animMode !== "off";
  const fullAnimation = animMode === "high";

  return (
    <motion.button
      ref={buttonRef}
      onClick={onClick}
      whileHover={shouldAnimate ? { scale: 1.02 } : {}}
      whileTap={shouldAnimate ? { scale: 0.98 } : {}}
      className={`
        glow-toggle-button
        relative px-8 py-3 rounded-xl font-semibold text-sm
        overflow-hidden transition-all duration-300
        ${isActive ? "glow-toggle-active" : "glow-toggle-inactive"}
      `}
      style={{
        background: isActive
          ? "linear-gradient(135deg, rgba(139, 92, 246, 0.3), rgba(236, 72, 153, 0.3))"
          : "rgba(255, 255, 255, 0.05)",
        border: isActive
          ? "1px solid rgba(139, 92, 246, 0.6)"
          : "1px solid rgba(255, 255, 255, 0.15)",
        color: "white",
        backdropFilter: "blur(10px)",
      }}
    >
      {/* Shine sweep effect (only on hover, balanced+ animation) */}
      {shouldAnimate && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          initial={{ x: "-100%", opacity: 0 }}
          whileHover={fullAnimation ? {
            x: "100%",
            opacity: [0, 0.5, 0],
            transition: { duration: 0.6, ease: "easeInOut" }
          } : {}}
          style={{
            background: "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)",
          }}
        />
      )}

      {/* Active glow (persistent when active, high animation only) */}
      {isActive && fullAnimation && (
        <>
          <motion.div
            className="absolute inset-0 pointer-events-none rounded-xl"
            animate={{
              boxShadow: [
                "0 0 10px rgba(139, 92, 246, 0.4), inset 0 0 10px rgba(139, 92, 246, 0.2)",
                "0 0 20px rgba(139, 92, 246, 0.6), inset 0 0 15px rgba(139, 92, 246, 0.3)",
                "0 0 10px rgba(139, 92, 246, 0.4), inset 0 0 10px rgba(139, 92, 246, 0.2)",
              ],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          {/* Border glow animation */}
          <motion.div
            className="absolute inset-0 pointer-events-none rounded-xl"
            animate={{
              borderColor: [
                "rgba(139, 92, 246, 0.6)",
                "rgba(236, 72, 153, 0.6)",
                "rgba(139, 92, 246, 0.6)",
              ],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{
              border: "1px solid rgba(139, 92, 246, 0.6)",
            }}
          />
        </>
      )}

      {/* Content */}
      <span className="relative z-10">{children}</span>
    </motion.button>
  );
}
