/**
 * LegalModalBase — shared premium modal shell for Privacy Policy & Terms.
 *
 * Features:
 *  • createPortal to body (escapes any stacking context)
 *  • Scroll progress bar (top edge)
 *  • Sticky header with title + close button
 *  • Body scroll lock while open
 *  • Escape key to close
 *  • Backdrop click to close
 *  • Bottom-sheet on mobile, centred card on sm+
 *  • Glassmorphism matching AttendX design language
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, FileText } from "lucide-react";

// ─── Content types ────────────────────────────────────────────────────────────

export type ContentBlock =
  | { type: "p";          text: string }
  | { type: "ul";         items: string[] }
  | { type: "ol";         items: string[] }
  | { type: "meta";       text: string }      // e.g. "Effective Date: …"
  | { type: "divider" }

export interface LegalSection {
  heading?: string;
  blocks:   ContentBlock[];
}

export interface LegalModalBaseProps {
  open:     boolean;
  onClose:  () => void;
  title:    string;
  subtitle?: string;
  badge?:   string;
  sections: LegalSection[];
}

// ─── Component ────────────────────────────────────────────────────────────────

export function LegalModalBase({
  open, onClose, title, subtitle, badge, sections,
}: LegalModalBaseProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  // Body scroll lock
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // Reset scroll + progress on open
  useEffect(() => {
    if (open) {
      setProgress(0);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 0 }), 50);
    }
  }, [open]);

  // Scroll progress
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
  }, []);

  // Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const pct = `${Math.round(progress * 100)}%`;

  return createPortal(
    <AnimatePresence>
      {open && (
        /* Backdrop */
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[900] flex items-end sm:items-center justify-center"
          style={{ background: "rgba(0,0,0,0.78)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          {/* Sheet / Card */}
          <motion.div
            initial={{ scale: 0.93, y: 60, opacity: 0 }}
            animate={{ scale: 1,    y: 0,  opacity: 1 }}
            exit={{   scale: 0.93, y: 60, opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 360 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full sm:max-w-lg flex flex-col overflow-hidden"
            style={{
              maxHeight: "92dvh",
              background: "rgba(12,8,24,0.94)",
              backdropFilter: "blur(36px)",
              WebkitBackdropFilter: "blur(36px)",
              border: "1px solid rgba(167,139,250,0.22)",
              borderRadius: "24px 24px 0 0",
              boxShadow: "0 -8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(167,139,250,0.08) inset",
            }}
          >
            {/* Scroll progress bar (top edge) */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-white/5 z-10">
              <motion.div
                className="h-full rounded-full"
                style={{
                  width: pct,
                  background: "linear-gradient(90deg, #a78bfa, #f472b6)",
                  boxShadow: "0 0 8px rgba(167,139,250,0.6)",
                }}
                transition={{ duration: 0.1 }}
              />
            </div>

            {/* Drag handle (mobile) */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Sticky header */}
            <div
              className="sticky top-0 z-10 flex items-center gap-3 px-5 py-4"
              style={{
                background: "rgba(12,8,24,0.96)",
                borderBottom: "1px solid rgba(255,255,255,0.07)",
                backdropFilter: "blur(20px)",
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: "linear-gradient(135deg, rgba(167,139,250,0.25), rgba(244,114,182,0.2))", border: "1px solid rgba(167,139,250,0.3)" }}
              >
                <FileText size={16} className="text-purple-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm leading-tight truncate">{title}</p>
                {subtitle && <p className="text-white/40 text-xs mt-0.5">{subtitle}</p>}
              </div>
              {badge && (
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ background: "rgba(167,139,250,0.15)", color: "rgba(167,139,250,0.9)", border: "1px solid rgba(167,139,250,0.25)" }}
                >
                  {badge}
                </span>
              )}
              {/* Progress % badge */}
              <span className="text-[10px] text-white/30 flex-shrink-0 font-mono w-8 text-right">{pct}</span>
              <motion.button
                whileHover={{ scale: 1.08, background: "rgba(255,255,255,0.12)" }}
                whileTap={{ scale: 0.93 }}
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors"
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <X size={15} className="text-white/70" />
              </motion.button>
            </div>

            {/* Scrollable body */}
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-6"
              style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(167,139,250,0.3) transparent" }}
            >
              {sections.map((section, si) => (
                <motion.div
                  key={si}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: si * 0.03, duration: 0.3 }}
                  className="space-y-2"
                >
                  {section.heading && (
                    <h3
                      className="text-sm font-bold text-white/90 flex items-center gap-2"
                      style={{ letterSpacing: "0.01em" }}
                    >
                      <span
                        className="w-1 h-4 rounded-full flex-shrink-0"
                        style={{ background: "linear-gradient(180deg, #a78bfa, #f472b6)" }}
                      />
                      {section.heading}
                    </h3>
                  )}
                  {section.blocks.map((block, bi) => {
                    if (block.type === "divider") {
                      return <div key={bi} className="h-px bg-white/6 my-1" />;
                    }
                    if (block.type === "meta") {
                      return (
                        <p key={bi} className="text-[11px] text-white/35 font-mono">{block.text}</p>
                      );
                    }
                    if (block.type === "p") {
                      return (
                        <p key={bi} className="text-sm text-white/65 leading-relaxed">{block.text}</p>
                      );
                    }
                    if (block.type === "ul") {
                      return (
                        <ul key={bi} className="space-y-1.5 pl-1">
                          {block.items.map((item, ii) => (
                            <li key={ii} className="flex items-start gap-2 text-sm text-white/60 leading-relaxed">
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 bg-purple-400/50" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    if (block.type === "ol") {
                      return (
                        <ol key={bi} className="space-y-1.5 pl-1">
                          {block.items.map((item, ii) => (
                            <li key={ii} className="flex items-start gap-2.5 text-sm text-white/60 leading-relaxed">
                              <span
                                className="mt-0.5 w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold"
                                style={{ background: "rgba(167,139,250,0.15)", color: "rgba(167,139,250,0.9)" }}
                              >
                                {ii + 1}
                              </span>
                              {item}
                            </li>
                          ))}
                        </ol>
                      );
                    }
                    return null;
                  })}
                </motion.div>
              ))}

              {/* Bottom padding */}
              <div className="h-6" />
            </div>

            {/* Footer */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ borderTop: "1px solid rgba(255,255,255,0.07)", background: "rgba(12,8,24,0.96)" }}
            >
              <p className="text-xs text-white/30">Scroll to read the full document</p>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{
                  background: "linear-gradient(135deg, #a78bfa, #f472b6)",
                  color: "white",
                  boxShadow: "0 4px 16px rgba(167,139,250,0.35)",
                }}
              >
                Done
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
