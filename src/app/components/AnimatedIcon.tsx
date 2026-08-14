import { motion } from "motion/react";
import { type LucideIcon } from "lucide-react";
import { useAnimatedIcons } from "../utils/animationMode";

export type IconAnim =
  | "breathe"  // subtle scale pulse – generic idle
  | "float"    // gentle y oscillation – notifications, messages
  | "pulse"    // scale + opacity – status indicators
  | "shake"    // periodic horizontal shake – warnings / errors
  | "spin"     // continuous rotation – loading / refresh
  | "signal"   // scale pulse – bell, wifi, communication
  | "scan"     // scale + opacity beat – security / face / fingerprint
  | "bounce"   // spring hop – nav, action buttons
  | "none";    // no idle animation

interface AnimatedIconProps {
  icon: LucideIcon;
  size?: number;
  /** className forwarded to the lucide SVG (colors, strokes) */
  iconCls?: string;
  /** className on the motion wrapper (positioning, layout) */
  className?: string;
  anim?: IconAnim;
  /** When true, applies active emphasis pulse */
  active?: boolean;
  strokeWidth?: number;
  delay?: number;
  style?: React.CSSProperties;
  /** Force enable or disable animation for specific instance if needed */
  forceAnimate?: boolean;
}

const IDLE: Record<IconAnim, { animate: object; transition: object }> = {
  breathe: {
    animate: { scale: [1, 1.05, 1] },
    transition: { duration: 3.2, repeat: Infinity, ease: [0.4, 0, 0.6, 1] },
  },
  float: {
    animate: { y: [0, -2, 0] },
    transition: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
  },
  pulse: {
    animate: { scale: [1, 1.1, 1], opacity: [1, 0.65, 1] },
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
  },
  shake: {
    animate: { x: [0, -2.5, 2.5, -1.5, 1.5, 0] },
    transition: { duration: 0.55, repeat: Infinity, repeatDelay: 3.5 },
  },
  spin: {
    animate: { rotate: 360 },
    transition: { duration: 1.6, repeat: Infinity, ease: "linear" },
  },
  signal: {
    animate: { scale: [1, 1.15, 1], opacity: [1, 0.6, 1] },
    transition: { duration: 1.4, repeat: Infinity, ease: "easeInOut" },
  },
  scan: {
    animate: { scale: [1, 1.07, 0.97, 1.04, 1], opacity: [1, 0.8, 1, 0.85, 1] },
    transition: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
  },
  bounce: {
    animate: { y: [0, -3, 0] },
    transition: {
      duration: 0.55,
      repeat: Infinity,
      repeatDelay: 2.4,
      ease: [0.36, 0.07, 0.19, 0.97],
    },
  },
  none: {
    animate: {},
    transition: {},
  },
};

const ACTIVE = {
  animate: { scale: [1, 1.18, 1], opacity: [1, 0.75, 1] },
  transition: { duration: 1.4, repeat: Infinity, ease: "easeInOut" },
};

const HOVER = { scale: 1.18, transition: { type: "spring", stiffness: 420, damping: 14 } };
const TAP = { scale: 0.8, transition: { type: "spring", stiffness: 600, damping: 20 } };

export function AnimatedIcon({
  icon: Icon,
  size,
  iconCls,
  className,
  anim = "breathe",
  active = false,
  strokeWidth,
  delay = 0,
  style,
  forceAnimate,
}: AnimatedIconProps) {
  const [globalAnimatedIcons] = useAnimatedIcons();
  const shouldAnimate = forceAnimate !== undefined ? forceAnimate : globalAnimatedIcons;

  const effectiveAnim = shouldAnimate ? anim : "none";
  const effectiveActive = shouldAnimate ? active : false;

  const { animate, transition } = effectiveActive ? ACTIVE : IDLE[effectiveAnim];

  return (
    <motion.span
      className={`inline-flex items-center justify-center${className ? ` ${className}` : ""}`}
      style={{ willChange: "transform", ...style }}
      animate={animate}
      transition={{ ...transition, delay }}
      whileHover={shouldAnimate ? HOVER : undefined}
      whileTap={shouldAnimate ? TAP : undefined}
    >
      <Icon size={size} className={iconCls} strokeWidth={strokeWidth} />
    </motion.span>
  );
}

