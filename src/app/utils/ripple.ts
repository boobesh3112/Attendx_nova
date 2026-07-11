import { useRef, useCallback } from "react";
import { effectiveAnimLevel } from "./animationMode";

const CSS_ID = "attendx-ripple-css";

function injectCSS(): void {
  if (document.getElementById(CSS_ID)) return;
  const style = document.createElement("style");
  style.id = CSS_ID;
  style.textContent = `
@keyframes attendx-ripple-expand {
  from { transform: scale(0); opacity: 0.55; }
  to   { transform: scale(4); opacity: 0; }
}
@keyframes attendx-ripple-glow {
  from { transform: scale(0); opacity: 0.7; }
  to   { transform: scale(5); opacity: 0; }
}
.attendx-ripple-host {
  position: relative;
  overflow: hidden;
}
.attendx-ripple-el {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  transform: scale(0);
}
  `;
  document.head.appendChild(style);
}

export interface RippleOptions {
  color?: string;
  duration?: number;
  glow?: boolean;
}

export function triggerRipple(
  e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent,
  container: HTMLElement,
  opts: RippleOptions = {}
): void {
  const level = effectiveAnimLevel();
  if (level === "off") return;

  injectCSS();
  container.classList.add("attendx-ripple-host");

  const rect = container.getBoundingClientRect();
  let clientX: number, clientY: number;

  if ("touches" in e && e.touches.length > 0) {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  } else if ("clientX" in e) {
    clientX = e.clientX;
    clientY = e.clientY;
  } else {
    clientX = rect.left + rect.width / 2;
    clientY = rect.top + rect.height / 2;
  }

  const x = clientX - rect.left;
  const y = clientY - rect.top;

  const size = Math.max(rect.width, rect.height);
  const color = opts.color ?? "rgba(255,255,255,0.25)";
  const duration = opts.duration ?? (level === "high" ? 600 : 450);

  const el = document.createElement("div");
  el.className = "attendx-ripple-el";
  el.style.cssText = `
    width: ${size}px;
    height: ${size}px;
    left: ${x - size / 2}px;
    top: ${y - size / 2}px;
    background: ${color};
    animation: ${opts.glow && level === "high" ? "attendx-ripple-glow" : "attendx-ripple-expand"} ${duration}ms cubic-bezier(0.4,0,0.2,1) forwards;
    ${level === "high" && opts.glow ? `box-shadow: 0 0 20px ${color};` : ""}
  `;

  container.appendChild(el);
  setTimeout(() => el.remove(), duration + 50);
}

export function useRipple(opts: RippleOptions = {}) {
  const ref = useRef<HTMLElement | null>(null);

  const onPointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (ref.current) triggerRipple(e, ref.current, opts);
  }, [opts]);

  return { ref, onPointerDown };
}
