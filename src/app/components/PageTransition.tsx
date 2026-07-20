import { effectiveAnimLevel as getAnimLevel } from "../utils/animationMode";
import { motion, AnimatePresence } from "motion/react";
import { ReactNode } from "react";
import { useLocation } from "react-router";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}


export function PageTransition({ children, className = "" }: PageTransitionProps) {
  const level = getAnimLevel();
  if (level === "off") return <div className={className}>{children}</div>;

  const variants =
    level === "balanced"
      ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.25 } }, exit: { opacity: 0, transition: { duration: 0.18 } } }
      : { initial: { opacity: 0, y: 18, filter: "blur(6px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.38, ease: [0.25, 0.46, 0.45, 0.94] } }, exit: { opacity: 0, y: -12, filter: "blur(4px)", transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } } };

  return (
    <motion.div className={className} initial="initial" animate="animate" exit="exit" variants={variants} style={{ willChange: "transform, opacity, filter" }}>
      {children}
    </motion.div>
  );
}

export function FadeTransition({ children, className = "" }: PageTransitionProps) {
  const level = getAnimLevel();
  if (level === "off") return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: level === "balanced" ? 0.2 : 0.3 }}>
      {children}
    </motion.div>
  );
}

export function ScaleTransition({ children, className = "" }: PageTransitionProps) {
  const level = getAnimLevel();
  if (level === "off") return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0, scale: 0.94, filter: "blur(4px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} exit={{ opacity: 0, scale: 0.96, filter: "blur(4px)" }} transition={{ duration: 0.32, ease: [0.34, 1.56, 0.64, 1] }} style={{ willChange: "transform, opacity, filter" }}>
      {children}
    </motion.div>
  );
}

export function RouterPageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition key={pathname}>{children}</PageTransition>
    </AnimatePresence>
  );
}
