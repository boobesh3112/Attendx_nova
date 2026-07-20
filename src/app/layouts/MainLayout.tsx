import { Outlet, useNavigate, useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { Home, CheckSquare, Users, User, Calendar, GraduationCap } from "lucide-react";
import { AIChatbot } from "../components/AIChatbot";
import { AutoLogoutWarning } from "../components/AutoLogoutWarning";
import { useState, useRef, useEffect, useCallback } from "react";
import { useScreenSize, getNavConfig } from "../hooks/useScreenSize";
import { shakeDetector, loadShakeSettings } from "../utils/shakeGestures";
import { triggerRipple } from "../utils/ripple";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { useAutoLogout } from "../hooks/useAutoLogout";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { ScrollProgress } from "../components/ScrollProgress";
import { ExitConfirmation } from "../components/ExitConfirmation";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

// Gaussian falloff calculation for smooth magnification
function calculateMagnification(distance: number, maxDistance: number = 150): number {
  if (distance > maxDistance) return 1;

  // Gaussian curve for smooth falloff
  const normalizedDistance = distance / maxDistance;
  const magnification = 1 + (0.6 * Math.exp(-3 * normalizedDistance * normalizedDistance));

  return magnification;
}

// Calculate vertical float based on magnification
function calculateFloat(magnification: number): number {
  return (magnification - 1) * -20; // Negative = upward movement
}

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const navRef = useRef<HTMLDivElement>(null);
  const [mouseX, setMouseX] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { showWarning, secondsLeft, stayLoggedIn, doLogout } = useAutoLogout();
  const scrollRef   = useRef<HTMLDivElement>(null);
  const { width }   = useScreenSize();
  const navConfig   = getNavConfig(width);

  const navItems = [
    { path: "/app",            icon: Home,          label: "Home",      key: "h" },
    { path: "/app/mark",       icon: CheckSquare,   label: "Mark",      key: "m" },
    { path: "/app/timetable",  icon: Calendar,      label: "Timetable", key: "t" },
    { path: "/app/students",   icon: Users,         label: "Students",  key: "s" },
    { path: "/app/faculty",    icon: GraduationCap, label: "Faculty",   key: "f" },
    { path: "/app/profile",    icon: User,          label: "Profile",   key: "p" },
  ];

  // Shake gesture handler
  const handleShake = useCallback(() => {
    const s = loadShakeSettings();
    if (!s.enabled || s.action === "none") return;
    if (s.action === "navigate_home" || s.action === "refresh_dashboard") navigate("/app");
    else if (s.action === "navigate_mark" || s.action === "mark_attendance" || s.action === "quick_attendance") navigate("/app/mark");
    else if (s.action === "navigate_students") navigate("/app/students");
    else if (s.action === "navigate_faculty") navigate("/app/faculty");
    else if (s.action === "open_timetable") navigate("/app/timetable");
    else if (s.action === "navigate_profile") navigate("/app/profile");
    else if (s.action === "toggle_theme") window.dispatchEvent(new CustomEvent("attendx-toggle-theme"));
    else if (s.action === "open_ai_assistant") window.dispatchEvent(new CustomEvent("attendx-open-chatbot"));
    else if (s.action === "open_notifications") window.dispatchEvent(new CustomEvent("attendx-open-notifications"));
  }, [navigate]);

  useEffect(() => {
    shakeDetector.start(handleShake);
    return () => shakeDetector.stop();
  }, [handleShake]);

  // Keyboard shortcuts — navigate between pages
  useKeyboardShortcuts(
    navItems.map((item) => ({
      key: item.key,
      description: `Go to ${item.label}`,
      action: () => { navigate(item.path); sounds.playPageTransition(); haptics.light(); },
    }))
  );

  const isActive = (path: string) => {
    if (path === "/app") {
      return location.pathname === "/app";
    }
    return location.pathname.startsWith(path);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!navRef.current) return;
    const rect = navRef.current.getBoundingClientRect();
    setMouseX(e.clientX - rect.left);
  };

  const handleMouseLeave = () => {
    setMouseX(null);
    setHoveredIndex(null);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!navRef.current || e.touches.length === 0) return;
    const rect = navRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    setMouseX(touch.clientX - rect.left);
  };

  const handleTouchEnd = () => {
    setMouseX(null);
    setHoveredIndex(null);
  };

  const getIconTransform = (index: number) => {
    if (mouseX === null || !itemRefs.current[index]) {
      return { scale: 1, y: 0 };
    }

    const itemRect = itemRefs.current[index]!.getBoundingClientRect();
    const navRect = navRef.current!.getBoundingClientRect();
    const itemCenter = itemRect.left - navRect.left + itemRect.width / 2;
    const distance = Math.abs(mouseX - itemCenter);

    const magnification = calculateMagnification(distance);
    const float = calculateFloat(magnification);

    return { scale: magnification, y: float };
  };

  return (
    <div className="min-h-screen gradient-bg flex flex-col">
      {/* Main content — per-page Suspense + animation handled in routes.tsx PageShell */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto pb-28">
        <Outlet />
      </div>

      {/* AI Chatbot (global floating) */}
      <AIChatbot />

      {/* Scroll progress indicator */}
      <ScrollProgress container={scrollRef as React.RefObject<HTMLElement>} />

      {/* Custom exit confirmation (intercepts back button + beforeunload) */}
      <ExitConfirmation />

      {/* Auto logout warning */}
      <AutoLogoutWarning
        show={showWarning}
        secondsLeft={secondsLeft}
        onStay={stayLoggedIn}
        onLogout={doLogout}
      />

      {/* Bottom Navigation Dock with Magnification */}
      <motion.nav
        ref={navRef}
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="fixed bottom-0 left-0 right-0 glass-strong border-t border-white/10 z-50 transition-all duration-300"
        style={{ willChange: "transform" }}
      >
        <div className="flex items-stretch relative" style={{ maxWidth: "100%" }}>
          {/* Active indicator background with spring animation */}
          {navItems.map((item, i) => {
            const active = isActive(item.path);
            if (!active) return null;

            return (
              <motion.div
                key={`indicator-${item.path}`}
                layoutId="activeIndicator"
                className="absolute bg-white/20 rounded-xl"
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 30,
                  mass: 0.8,
                }}
                style={{
                  width: itemRefs.current[i]?.offsetWidth || 0,
                  height: itemRefs.current[i]?.offsetHeight || 0,
                  left: itemRefs.current[i]?.offsetLeft || 0,
                  top: itemRefs.current[i]?.offsetTop || 0,
                  zIndex: 0,
                }}
              />
            );
          })}

          {navItems.map((item, index) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            const transform = getIconTransform(index);

            return (
              <motion.button
                key={item.path}
                ref={(el) => (itemRefs.current[index] = el)}
                onClick={(e) => {
                  if (itemRefs.current[index]) triggerRipple(e, itemRefs.current[index]!, { color: "rgba(167,139,250,0.3)", glow: true });
                  if (!isActive(item.path)) {
                    sounds.playPageTransition();
                    haptics.light();
                  }
                  navigate(item.path);
                }}
                onMouseEnter={() => { setHoveredIndex(index); sounds.playHover(); }}
                onMouseLeave={() => setHoveredIndex(null)}
                whileTap={{ scale: 0.9 }}
                className={`relative flex-1 min-w-0 flex flex-col items-center justify-center rounded-xl transition-all duration-300 ${navConfig.itemClass} ${
                  active ? "text-white" : "text-white/50"
                }`}
                style={{ zIndex: 1, willChange: "transform" }}
              >
                {/* Icon with dock magnification */}
                <motion.div
                  animate={{
                    scale: transform.scale,
                    y: transform.y,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                    mass: 0.5,
                  }}
                  className="p-1 rounded-xl"
                  style={{ willChange: "transform" }}
                >
                  {active ? (
                    <motion.span
                      className="inline-flex"
                      animate={{ scale: [1, 1.15, 1], opacity: [1, 0.75, 1] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                      style={{ willChange: "transform, opacity" }}
                    >
                      <Icon size={navConfig.iconSize} />
                    </motion.span>
                  ) : (
                    <motion.span
                      className="inline-flex"
                      animate={{ y: [0, -1.5, 0] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: index * 0.3 }}
                      style={{ willChange: "transform" }}
                    >
                      <Icon size={navConfig.iconSize} />
                    </motion.span>
                  )}
                </motion.div>

                {/* Label with synchronized float */}
                <motion.span
                  animate={{
                    y: transform.y * 0.3, // Subtle label movement
                    opacity: transform.scale > 1.2 ? 0.7 : 1,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                  }}
                  className={`${navConfig.labelClass} font-medium truncate w-full text-center leading-none transition-all duration-300`}
                  style={{ willChange: "transform, opacity" }}
                >
                  {item.label}
                </motion.span>

                {/* Tooltip on hover — rendered outside overflow constraint */}
                <AnimatePresence>
                  {hoveredIndex === index && !active && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-black/85 backdrop-blur-sm text-white text-xs rounded-lg whitespace-nowrap pointer-events-none shadow-lg"
                      style={{ willChange: "transform, opacity", zIndex: 60 }}
                    >
                      {item.label}
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-black/85 rotate-45" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}
