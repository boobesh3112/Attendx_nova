import { useEffect, useRef, useState } from "react";

const LIVE2D_MODELS = [
  {
    id: "mao",
    url: "/live2d-models/mao_pro/runtime/mao_pro.model3.json",
  },
  {
    id: "shizuku",
    url: "/live2d-models/shizuku/runtime/shizuku.model3.json",
  },
];

export function Live2DScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedIndex] = useState(() => Math.floor(Math.random() * LIVE2D_MODELS.length));

  useEffect(() => {
    if (typeof window === "undefined" || !canvasRef.current || !containerRef.current) {
      return;
    }

    let app: any;
    let resizeObserver: ResizeObserver | null = null;
    let cancelled = false;
    const loadedModels: any[] = [];

    const updateLayout = () => {
      if (!containerRef.current || !app) return;

      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      app.renderer.resize(width, height);

      const isDesktop = width >= 768;

      loadedModels.forEach((model, index) => {
        if (!model) return;

        if (isDesktop) {
          model.visible = true;
          model.alpha = 0.68;
          model.x = index === 0 ? width * 0.18 : width * 0.82;
          model.y = height * 0.96;
          model.scale.set(Math.min(width / 1800, 1.05));
        } else {
          const isSelected = index === selectedIndex;
          model.visible = isSelected;
          model.alpha = isSelected ? 0.55 : 0;
          if (isSelected) {
            model.x = width * 0.5;
            model.y = height * 0.95;
            model.scale.set(Math.min(width / 1000, 0.95));
          }
        }
      });
    };

    const createScene = async () => {
      try {
        const PIXI = await import("pixi.js");
        const { Application } = PIXI;
        (window as any).PIXI = PIXI;

        const loadScript = async (src: string) => {
          if (document.querySelector(`script[src="${src}"]`)) return;
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = src;
            script.async = false;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
            document.head.appendChild(script);
          });
        };

        // Cubism 3/4 Core — self-hosted, downloaded from Live2D's official SDK
        await loadScript("/live2dcubismcore.min.js");
        const { Live2DModel } = await import("pixi-live2d-display/cubism4");

        if (cancelled || !canvasRef.current || !containerRef.current) return;

        app = new Application({
          view: canvasRef.current,
          backgroundAlpha: 0,
          autoDensity: true,
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });

        for (const modelInfo of LIVE2D_MODELS) {
          try {
            const model = await (Live2DModel as any).from(modelInfo.url);
            model.anchor.set(0.5, 1);
            model.interactive = false;
            model.buttonMode = false;
            model.alpha = 0;
            model.scale.set(0.8);
            model.x = containerRef.current.clientWidth / 2;
            model.y = containerRef.current.clientHeight * 0.95;
            app.stage.addChild(model);
            loadedModels.push(model);
          } catch (error) {
            console.warn("Failed to load Live2D model:", modelInfo.url, error);
          }
        }

        updateLayout();
      } catch (error) {
        console.warn("Live2D scene failed to initialize:", error);
      }
    };

    createScene();

    resizeObserver = new ResizeObserver(updateLayout);
    resizeObserver.observe(containerRef.current);

    return () => {
      cancelled = true;
      if (resizeObserver && containerRef.current) {
        resizeObserver.unobserve(containerRef.current);
      }
      if (app) {
        app.destroy(true, { children: true, texture: true, baseTexture: true });
      }
    };
  }, [selectedIndex]);

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-none overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
