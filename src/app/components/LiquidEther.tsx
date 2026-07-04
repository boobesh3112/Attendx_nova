import { useEffect, useRef } from "react";

interface FluidBlob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hue: number;
  alpha: number;
}

type ThemeMode = "light" | "dark" | "amoled";

function getTheme(): ThemeMode {
  const saved = localStorage.getItem("app-theme-mode") as ThemeMode | null;
  return saved || "dark";
}

function getAccentHue(): number {
  const accent = localStorage.getItem("accentColor") || "purple";
  const hueMap: Record<string, number> = {
    purple: 270,
    blue: 220,
    green: 160,
    orange: 25,
    pink: 330,
    teal: 180,
  };
  return hueMap[accent] ?? 270;
}

function getThemeConfig(theme: ThemeMode, baseHue: number) {
  switch (theme) {
    case "light":
      return {
        bg: `hsla(${baseHue}, 40%, 92%, 1)`,
        blobs: [
          { hue: baseHue, sat: 55, light: 75, alpha: 0.35 },
          { hue: (baseHue + 30) % 360, sat: 50, light: 80, alpha: 0.28 },
          { hue: (baseHue - 30 + 360) % 360, sat: 45, light: 70, alpha: 0.22 },
          { hue: (baseHue + 60) % 360, sat: 40, light: 85, alpha: 0.18 },
        ],
        blurAmount: 60,
        speed: 0.4,
      };
    case "amoled":
      return {
        bg: "hsla(0,0%,0%,1)",
        blobs: [
          { hue: baseHue, sat: 60, light: 15, alpha: 0.45 },
          { hue: (baseHue + 20) % 360, sat: 55, light: 12, alpha: 0.35 },
          { hue: (baseHue - 20 + 360) % 360, sat: 50, light: 10, alpha: 0.28 },
          { hue: (baseHue + 40) % 360, sat: 45, light: 8, alpha: 0.2 },
        ],
        blurAmount: 80,
        speed: 0.2,
      };
    default: // dark
      return {
        bg: `hsla(${baseHue}, 25%, 8%, 1)`,
        blobs: [
          { hue: baseHue, sat: 65, light: 30, alpha: 0.5 },
          { hue: (baseHue + 35) % 360, sat: 60, light: 25, alpha: 0.4 },
          { hue: (baseHue - 25 + 360) % 360, sat: 55, light: 35, alpha: 0.32 },
          { hue: (baseHue + 55) % 360, sat: 50, light: 20, alpha: 0.24 },
        ],
        blurAmount: 70,
        speed: 0.3,
      };
  }
}

interface LiquidEtherProps {
  active?: boolean; // pause when chatbot is closed
}

export function LiquidEther({ active = true }: LiquidEtherProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const blobsRef = useRef<FluidBlob[]>([]);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d")!;
    const theme = getTheme();
    const baseHue = getAccentHue();
    const config = getThemeConfig(theme, baseHue);

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      initBlobs();
    };

    const initBlobs = () => {
      const w = canvas.width;
      const h = canvas.height;
      blobsRef.current = config.blobs.map((b, i): FluidBlob => ({
        x: (w * (0.2 + (i * 0.22))),
        y: (h * (0.3 + (i % 2) * 0.3)),
        vx: (Math.random() - 0.5) * config.speed,
        vy: (Math.random() - 0.5) * config.speed,
        radius: Math.min(w, h) * (0.22 + i * 0.06),
        hue: b.hue,
        alpha: b.alpha,
      }));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const loop = () => {
      if (!activeRef.current || document.hidden) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;

      // Clear with slight trail effect for smoother motion
      ctx.fillStyle = config.bg;
      ctx.fillRect(0, 0, w, h);

      const blobs = blobsRef.current;
      const blobConfigs = config.blobs;

      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        const bc = blobConfigs[i];

        // Bounce off edges with padding
        const pad = b.radius * 0.3;
        if (b.x < pad || b.x > w - pad) b.vx *= -1;
        if (b.y < pad || b.y > h - pad) b.vy *= -1;

        // Clamp position
        b.x = Math.max(pad, Math.min(w - pad, b.x + b.vx));
        b.y = Math.max(pad, Math.min(h - pad, b.y + b.vy));

        // Add gentle drift
        b.vx += (Math.random() - 0.5) * 0.01;
        b.vy += (Math.random() - 0.5) * 0.01;

        // Limit speed
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (speed > config.speed * 1.5) {
          b.vx = (b.vx / speed) * config.speed * 1.5;
          b.vy = (b.vy / speed) * config.speed * 1.5;
        }

        // Draw radial gradient blob
        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius);
        grad.addColorStop(0, `hsla(${bc.hue}, ${bc.sat}%, ${bc.light}%, ${bc.alpha})`);
        grad.addColorStop(0.5, `hsla(${(bc.hue + 15) % 360}, ${bc.sat - 5}%, ${bc.light + 5}%, ${bc.alpha * 0.6})`);
        grad.addColorStop(1, `hsla(${bc.hue}, ${bc.sat}%, ${bc.light}%, 0)`);

        ctx.save();
        ctx.filter = `blur(${config.blurAmount}px)`;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    const onVisibilityChange = () => {
      // No-op, handled inside loop
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
        willChange: "transform",
      }}
    />
  );
}
