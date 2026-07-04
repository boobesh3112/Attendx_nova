import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
import { motion } from "motion/react";
import { LucideIcon } from "lucide-react";
import { GlowBorder } from "./GlowBorder";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
  iconColor?: string;
  gradient?: [string, string];
}


export function EmptyState({ icon: Icon, title, description, action, iconColor = "rgba(167,139,250,0.9)", gradient = ["#a78bfa", "#f472b6"] }: EmptyStateProps) {
  const level = getAnimLevel();

  const inner = (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="glass-strong rounded-2xl p-12 text-center">
      <motion.div
        initial={{ scale: 0, rotate: -15 }} animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 18 }}
        className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center relative"
        style={{ background: `radial-gradient(circle, ${gradient[0]}22, ${gradient[1]}11)`, border: `1.5px solid ${gradient[0]}44`, boxShadow: level !== "off" ? `0 0 28px ${gradient[0]}30` : undefined }}
      >
        {level !== "off" && (
          <motion.div className="absolute inset-0 rounded-full pointer-events-none" animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0, 0.4] }} transition={{ duration: 2.8, repeat: Infinity }} style={{ border: `1px solid ${gradient[0]}55` }} />
        )}
        <motion.div animate={level !== "off" ? { y: [0, -6, 0] } : {}} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
          <Icon size={38} style={{ color: iconColor }} strokeWidth={1.5} />
        </motion.div>
      </motion.div>

      <motion.h3 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="text-xl font-semibold text-white mb-2">{title}</motion.h3>
      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }} className="text-white/60 mb-6 max-w-xs mx-auto leading-relaxed">{description}</motion.p>

      {action && (
        <motion.button
          initial={{ opacity: 0, scale: 0.88 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.42, type: "spring", stiffness: 350, damping: 20 }}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}
          onClick={action.onClick}
          className="px-7 py-3 rounded-xl font-semibold text-white"
          style={{ background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`, boxShadow: `0 4px 18px ${gradient[0]}40` }}
        >{action.label}</motion.button>
      )}
    </motion.div>
  );

  if (level === "off") return inner;
  return <GlowBorder intensity="subtle" colors={gradient} radius="1rem">{inner}</GlowBorder>;
}
