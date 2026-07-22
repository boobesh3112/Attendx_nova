import { useEffect, useRef, useState } from "react";
import { PremiumToggle } from "./PremiumToggle";

type Live2DModelInstance = any;

const LIVE2D_MODELS = [
  {
    id: "mao",
    url: "/live2d-models/mao_pro/runtime/mao_pro.model3.json",
    desktopScale: 0.82,
    mobileScale: 0.68,
    desktopX: 0.17,
    mobileY: 0.98,
    mobileOffsetY: 0,
  },
  {
    id: "shizuku",
    url: "/live2d-models/shizuku/runtime/shizuku.model3.json",
    desktopScale: 0.72,
    mobileScale: 0.62,
    desktopX: 0.80,
    mobileY: 0.98,
    mobileOffsetY: 0,
  },
];

export function Live2DScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<(() => void) | null>(null);
  const scaleRef = useRef([11, 65]);
  const [selectedIndex] = useState(() => Math.floor(Math.random() * LIVE2D_MODELS.length));
  const [scales, setScales] = useState([11, 65]);
  const [showScaleControls, setShowScaleControls] = useState(false);
  const [live2dEnabled, setLive2dEnabled] = useState(false);
  const live2dEnabledRef = useRef(false);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.shiftKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        setShowScaleControls((visible) => !visible);
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const updateScale = (index: number, value: number) => {
    scaleRef.current[index] = value;
    setScales((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
    requestAnimationFrame(() => layoutRef.current?.());
  };

  const updateLive2dEnabled = (enabled: boolean) => {
    live2dEnabledRef.current = enabled;
    setLive2dEnabled(enabled);
    requestAnimationFrame(() => layoutRef.current?.());
  };

  useEffect(() => {
    if (typeof window === "undefined" || !canvasRef.current || !containerRef.current) {
      return;
    }

    let app: any;
    let resizeObserver: ResizeObserver | null = null;
    let cancelled = false;
    const loadedModels: Array<{ model: Live2DModelInstance; config: (typeof LIVE2D_MODELS)[number] }> = [];
    let draggedModel: Live2DModelInstance | null = null;
    let dragOffset = { x: 0, y: 0 };

    const playMotion = (model: Live2DModelInstance, group: string) => {
      const motionManager = model.internalModel?.motionManager;
      if (!motionManager) return;

      try {
        motionManager.startRandomMotion(group, 2);
      } catch {
        try { motionManager.startRandomMotion("", 2); } catch { /* model has no motion */ }
      }
    };

    const onPointerMove = (event: any) => {
      if (!draggedModel || !app) return;
      const point = event.data.global;
      draggedModel.position.set(point.x - dragOffset.x, point.y - dragOffset.y);
    };

    const stopDragging = () => {
      if (!draggedModel) return;
      draggedModel.stopDrag?.();
      draggedModel = null;
      app?.stage?.off("pointermove", onPointerMove);
      app?.stage?.off("pointerup", stopDragging);
      app?.stage?.off("pointerupoutside", stopDragging);
    };

    const startDragging = (model: Live2DModelInstance, event: any) => {
      const point = event.data.global;
      draggedModel = model;
      dragOffset = { x: point.x - model.x, y: point.y - model.y };
      model.startDrag?.(point.x, point.y);
      app.stage.on("pointermove", onPointerMove);
      app.stage.on("pointerup", stopDragging);
      app.stage.on("pointerupoutside", stopDragging);
    };

    const updateLayout = () => {
      if (!containerRef.current || !app) return;

      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      app.renderer.resize(width, height);

      const isDesktop = width >= 768;

      loadedModels.forEach(({ model, config }, index) => {
        if (!model) return;

        if (isDesktop) {
          model.visible = live2dEnabledRef.current;
          model.alpha = 0.72;
          model.x = width * config.desktopX;
          model.y = height * 0.96;
          const scale = config.desktopScale * Math.min(width / 1280, 1) * Math.abs(scaleRef.current[index]) / 100;
          model.scale.set(scale * Math.sign(scaleRef.current[index] || 1), scale);
        } else {
          const isSelected = index === selectedIndex;
          model.visible = live2dEnabledRef.current && isSelected;
          model.alpha = isSelected && live2dEnabledRef.current ? 0.58 : 0;
          if (isSelected) {
            model.x = width * 0.5;
            model.y = height * config.mobileY + config.mobileOffsetY;
            const scale = config.mobileScale * Math.min(width / 390, 1) * Math.abs(scaleRef.current[index]) / 100;
            model.scale.set(scale * Math.sign(scaleRef.current[index] || 1), scale);
          }
        }
      });
    };

    layoutRef.current = updateLayout;

    const createScene = async () => {
      try {
        const PIXI = await import("pixi.js");
        const { Application } = PIXI;
        (window as any).PIXI = PIXI;

        const loadScript = async (src: string) => {
          const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
          if (existingScript) {
            if ((window as any).Live2DCubismCore) return;
            await new Promise<void>((resolve, reject) => {
              existingScript.addEventListener("load", () => resolve(), { once: true });
              existingScript.addEventListener("error", () => reject(new Error(`Failed to load script: ${src}`)), { once: true });
            });
            return;
          }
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
            if (cancelled || !app || !containerRef.current) {
              model.destroy?.({ children: true, texture: true, baseTexture: true });
              return;
            }
            model.anchor.set(0.5, 1);
            model.interactive = true;
            model.buttonMode = true;
            model.autoInteract = true;
            model.cursor = "grab";
            model.alpha = 0;
            model.scale.set(0.8);
            model.x = containerRef.current.clientWidth / 2;
            model.y = containerRef.current.clientHeight * 0.95;
            model.on("pointerdown", (event: any) => {
              model.cursor = "grabbing";
              startDragging(model, event);
            });
            model.on("pointerup", () => { model.cursor = "grab"; });
            model.on("pointerupoutside", () => { model.cursor = "grab"; });
            model.on("pointertap", () => {
              playMotion(model, modelInfo.id === "shizuku" ? "Tap" : "");
              if (modelInfo.id === "mao") model.expression?.("exp_01");
            });
            model.on("hit", (hitAreas: string[]) => {
              if (hitAreas?.some((area) => area.toLowerCase().includes("head"))) {
                if (modelInfo.id === "mao") model.expression?.("exp_01");
              }
            });
            app.stage.addChild(model);
            loadedModels.push({ model, config: modelInfo });
            playMotion(model, "Idle");
          } catch (error) {
            console.warn("Failed to load Live2D model:", modelInfo.url, error);
          }
        }

        app.stage.interactive = true;
        app.stage.hitArea = app.screen;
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
      layoutRef.current = null;
      if (resizeObserver && containerRef.current) {
        resizeObserver.unobserve(containerRef.current);
      }
      stopDragging();
      if (app) {
        app.destroy(true, { children: true, texture: true, baseTexture: true });
      }
    };
  }, [selectedIndex]);

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-auto overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ touchAction: "none" }}
      />
      <div className="absolute right-4 top-4 z-30 rounded-xl border border-white/15 bg-black/25 px-3 py-2 shadow-lg backdrop-blur-md sm:right-6 sm:top-6">
        <PremiumToggle
          checked={live2dEnabled}
          onChange={updateLive2dEnabled}
          label="2D models"
          sublabel={live2dEnabled ? "Visible" : "Hidden"}
          size="sm"
        />
      </div>
      {showScaleControls && (
        <div className="absolute inset-x-3 bottom-4 z-20 flex items-end justify-between gap-3 pointer-events-none sm:inset-x-6 sm:bottom-6">
          {LIVE2D_MODELS.map((model, index) => {
            const isSelected = index === selectedIndex;
            return (
              <label
                key={model.id}
                className={`${isSelected ? "flex" : "hidden md:flex"} pointer-events-auto w-40 sm:w-48 rounded-xl border border-white/20 bg-black/35 px-3 py-2 text-white shadow-lg backdrop-blur-md`}
              >
                <span className="w-full">
                  <span className="mb-1 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-white/80">
                    <span>{model.id}</span>
                    <output>{scales[index]}%</output>
                  </span>
                  <input
                    aria-label={`${model.id} character scale`}
                    type="range"
                    min="-150"
                    max="150"
                    step="1"
                    value={scales[index]}
                    onChange={(event) => updateScale(index, Number(event.target.value))}
                    className="w-full accent-purple-400"
                  />
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
