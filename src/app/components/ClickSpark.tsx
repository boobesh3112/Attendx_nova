import { useEffect, useRef, useCallback } from "react";
import { animationMode } from "../utils/animationMode";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0-1, decreasing
  size: number;
  color: string;
}

function getAccentColor(): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--accent-primary")
    .trim() || "#8b5cf6";
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : null;
}

const isMobile = () => window.matchMedia("(pointer: coarse)").matches;
const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ClickSpark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);
  const rafRef = useRef<number>(0);
  const activeRef = useRef(true);

  const getConfig = useCallback(() => {
    if (isMobile()) {
      return { sparkSize: 8, sparkRadius: 14, sparkCount: 6, duration: 350 };
    }
    return { sparkSize: 12, sparkRadius: 20, sparkCount: 10, duration: 450 };
  }, []);

  const spawnSparks = useCallback((x: number, y: number) => {
    if (prefersReducedMotion()) return;
    const { sparkCount, sparkRadius, sparkSize } = getConfig();
    const base = getAccentColor();
    const rgb = hexToRgb(base);
    const colors = rgb
      ? [
          `rgb(${rgb.r},${rgb.g},${rgb.b})`,
          `rgba(${rgb.r},${rgb.g},${rgb.b},0.8)`,
          `rgba(255,255,255,0.9)`,
          `rgba(${Math.min(rgb.r + 60, 255)},${Math.min(rgb.g + 30, 255)},${Math.min(rgb.b + 80, 255)},0.9)`,
        ]
      : ["#8b5cf6", "#a78bfa", "#ffffff", "#c4b5fd"];

    const newSparks: Spark[] = [];
    for (let i = 0; i < sparkCount; i++) {
      const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.5;
      const speed = sparkRadius * (0.6 + Math.random() * 0.8);
      newSparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed * 0.06,
        vy: Math.sin(angle) * speed * 0.06,
        life: 1,
        size: sparkSize * (0.5 + Math.random() * 0.6),
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    sparksRef.current.push(...newSparks);
  }, [getConfig]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const ctx = canvas.getContext("2d")!;
    const { duration } = getConfig();
    const decayPerFrame = 1 / (duration / (1000 / 60));

    const loop = () => {
      if (!activeRef.current) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      sparksRef.current = sparksRef.current.filter(s => s.life > 0);

      for (const s of sparksRef.current) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.05; // gravity
        s.vx *= 0.97; // friction
        s.life -= decayPerFrame;

        const alpha = Math.max(0, s.life);
        const radius = s.size * alpha;

        ctx.save();
        ctx.globalAlpha = alpha * alpha; // quadratic fade
        ctx.shadowColor = s.color;
        ctx.shadowBlur = radius * 2;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0.1, radius), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    const onClick = (e: MouseEvent | TouchEvent) => {
      if (!animationMode.sparkEnabled) return;
      let clientX: number, clientY: number;
      if (e instanceof TouchEvent) {
        const t = e.changedTouches[0];
        clientX = t.clientX;
        clientY = t.clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      spawnSparks(clientX, clientY);
    };

    const onVisibilityChange = () => {
      activeRef.current = !document.hidden;
    };

    document.addEventListener("click", onClick, { passive: true });
    document.addEventListener("touchend", onClick, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      document.removeEventListener("click", onClick);
      document.removeEventListener("touchend", onClick);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [spawnSparks, getConfig]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        pointerEvents: "none",
        willChange: "transform",
      }}
    />
  );
}
