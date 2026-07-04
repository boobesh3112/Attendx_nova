/**
 * Universal Modal — React Portal + body-scroll-lock + Escape + animations
 *
 * Renders via createPortal directly under document.body so fixed positioning
 * is always relative to the viewport — never broken by ancestor transforms,
 * will-change, or overflow:auto containers (the PageShell stacking-context bug).
 *
 * Supports nested modals (e.g. DeleteConfirm inside StudentDetails) via a
 * reference-counted scroll-lock so the page position is preserved correctly.
 */

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { effectiveAnimLevel } from "../utils/animationMode";

// ─── Scroll-lock helpers (reference-counted for nested modals) ────────────────

function lockBodyScroll() {
  const count = parseInt(document.body.dataset.modalCount ?? "0", 10);
  if (count === 0) {
    const scrollY = window.scrollY;
    document.body.dataset.scrollY   = String(scrollY);
    document.body.style.overflow    = "hidden";
    document.body.style.position    = "fixed";
    document.body.style.top         = `-${scrollY}px`;
    document.body.style.width       = "100%";
  }
  document.body.dataset.modalCount = String(count + 1);
}

function unlockBodyScroll() {
  const count    = parseInt(document.body.dataset.modalCount ?? "0", 10);
  const newCount = Math.max(0, count - 1);
  document.body.dataset.modalCount = String(newCount);
  if (newCount === 0) {
    const scrollY = parseInt(document.body.dataset.scrollY ?? "0", 10);
    document.body.style.overflow  = "";
    document.body.style.position  = "";
    document.body.style.top       = "";
    document.body.style.width     = "";
    window.scrollTo(0, scrollY);
  }
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface ModalProps {
  /** Modal content */
  children: React.ReactNode;
  /** Called when user closes (backdrop click / Escape / X button) */
  onClose: () => void;
  /** Optional header title */
  title?: string;
  /** Tailwind max-width class — default "max-w-md" */
  maxWidth?: string;
  /** Close when backdrop is clicked — default true */
  closeOnBackdrop?: boolean;
  /** Show the X close button — default true */
  showCloseButton?: boolean;
  /** CSS z-index of the modal — default 200 */
  zIndex?: number;
  /** Extra classes on the inner content panel */
  className?: string;
  /**
   * Align the panel to the bottom on mobile (sheet-style).
   * Desktop always centres. Default false.
   */
  sheet?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Modal({
  children,
  onClose,
  title,
  maxWidth       = "max-w-md",
  closeOnBackdrop = true,
  showCloseButton = true,
  zIndex         = 200,
  className      = "",
  sheet          = false,
}: ModalProps) {
  const level      = effectiveAnimLevel();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock body scroll on mount, restore on unmount
  useEffect(() => {
    lockBodyScroll();
    return unlockBodyScroll;
  }, []);

  // Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handler, { capture: true });
    return () => window.removeEventListener("keydown", handler, { capture: true });
  }, []);

  // Animation variants
  const backdropV = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit:    { opacity: 0 },
  };

  const panelV =
    level === "off"
      ? {}
      : sheet
      ? {
          initial: { y: "100%", opacity: 0 },
          animate: { y: 0,      opacity: 1,
            transition: { type: "spring", damping: 30, stiffness: 380 } },
          exit:    { y: "100%", opacity: 0,
            transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } },
        }
      : {
          initial: { scale: 0.92, y: 16, opacity: 0 },
          animate: { scale: 1,    y: 0,  opacity: 1,
            transition: { type: "spring", damping: 28, stiffness: 360 } },
          exit:    { scale: 0.95, y: 8,  opacity: 0,
            transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } },
        };

  const alignClass = sheet
    ? "items-end sm:items-center"
    : "items-center";

  const content = (
    <motion.div
      className={`fixed inset-0 flex ${alignClass} justify-center p-4`}
      style={{ zIndex }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      {...backdropV}
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />

      {/* Panel */}
      <motion.div
        className={[
          "relative w-full glass-strong rounded-3xl overflow-hidden",
          "max-h-[90vh] flex flex-col",
          maxWidth,
          sheet ? "rounded-b-none sm:rounded-3xl" : "",
          className,
        ].join(" ")}
        {...panelV}
        onClick={(e) => e.stopPropagation()}
        style={{ willChange: level !== "off" ? "transform, opacity" : undefined }}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between px-6 pt-6 pb-0 flex-shrink-0">
            {title ? (
              <h2 className="text-xl font-bold text-white">{title}</h2>
            ) : (
              <span />
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="glass p-2 rounded-xl text-white hover:bg-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-white/30"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );

  return createPortal(content, document.body);
}

// ─── Convenience: confirmation dialog ────────────────────────────────────────

export interface ConfirmModalProps {
  title: string;
  message: string | React.ReactNode;
  confirmLabel?: string;
  cancelLabel?:  string;
  onConfirm: () => void;
  onCancel:  () => void;
  danger?: boolean;
  zIndex?: number;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel  = "Cancel",
  onConfirm,
  onCancel,
  danger  = false,
  zIndex  = 220,
}: ConfirmModalProps) {
  return (
    <Modal
      onClose={onCancel}
      maxWidth="max-w-sm"
      showCloseButton={false}
      zIndex={zIndex}
    >
      <div className="text-center space-y-4">
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <p className="text-white/60 text-sm leading-relaxed">{message}</p>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onCancel}
            className="py-3.5 glass text-white rounded-2xl font-semibold border border-white/20 hover:bg-white/10 transition-all"
          >
            {cancelLabel}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            whileHover={{ scale: 1.02 }}
            onClick={onConfirm}
            className={`py-3.5 rounded-2xl font-semibold text-white transition-all ${
              danger
                ? "bg-gradient-to-r from-red-500 to-orange-500 shadow-lg shadow-red-500/30"
                : "bg-gradient-to-r from-purple-600 to-pink-600 shadow-lg shadow-purple-500/30"
            }`}
          >
            {confirmLabel}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}
