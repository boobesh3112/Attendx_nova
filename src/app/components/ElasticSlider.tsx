import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, useMotionValue, useTransform, useSpring, animate } from "motion/react";
import { VolumeX, Volume2 } from "lucide-react";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";

export interface ElasticSliderProps {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  startingValue?: number;
  defaultValue?: number;
  minValue?: number;
  maxValue?: number;
  isStepped?: boolean;
  stepSize?: number;
  value?: number;
  onChange?: (value: number) => void;
  className?: string;
  label?: string;
  showValueText?: boolean;
}

export function ElasticSlider({
  leftIcon = <VolumeX size={18} className="text-white/70" />,
  rightIcon = <Volume2 size={18} className="text-white/70" />,
  startingValue = 500,
  defaultValue = 750,
  minValue = 0,
  maxValue = 1000,
  isStepped = true,
  stepSize = 10,
  value: controlledValue,
  onChange,
  className = "",
  label = "Volume Control",
  showValueText = true,
}: ElasticSliderProps) {
  const initialVal = controlledValue !== undefined ? controlledValue : (defaultValue ?? startingValue);
  const [currentVal, setCurrentVal] = useState<number>(initialVal);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  
  const sliderRef = useRef<HTMLDivElement>(null);
  const lastStepRef = useRef<number>(initialVal);

  // Sync controlled value if passed
  useEffect(() => {
    if (controlledValue !== undefined) {
      setCurrentVal(controlledValue);
    }
  }, [controlledValue]);

  // Motion physics
  const dragX = useMotionValue(0);
  const scaleY = useSpring(1, { stiffness: 300, damping: 20 });
  const scaleX = useSpring(1, { stiffness: 300, damping: 20 });

  const clampAndStep = useCallback(
    (rawVal: number) => {
      let clamped = Math.max(minValue, Math.min(maxValue, rawVal));
      if (isStepped && stepSize > 0) {
        clamped = Math.round((clamped - minValue) / stepSize) * stepSize + minValue;
      }
      return Math.max(minValue, Math.min(maxValue, clamped));
    },
    [minValue, maxValue, isStepped, stepSize]
  );

  const percentage = Math.round(((currentVal - minValue) / (maxValue - minValue)) * 100);

  const updateValueFromPointer = useCallback(
    (clientX: number, isFinal = false) => {
      if (!sliderRef.current) return;
      const rect = sliderRef.current.getBoundingClientRect();
      const offsetX = clientX - rect.left;
      const rawRatio = Math.max(0, Math.min(1, offsetX / rect.width));
      const rawVal = minValue + rawRatio * (maxValue - minValue);
      const newVal = clampAndStep(rawVal);

      if (newVal !== currentVal) {
        setCurrentVal(newVal);
        if (onChange) onChange(newVal);

        // Haptic & Sound trigger when crossing steps
        if (Math.abs(newVal - lastStepRef.current) >= stepSize) {
          lastStepRef.current = newVal;
          haptics.light();
          if (!isDragging) {
            sounds.playClick();
          }
        }
      }
    },
    [minValue, maxValue, clampAndStep, currentVal, onChange, isDragging, stepSize]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    scaleY.set(1.15);
    scaleX.set(0.98);
    updateValueFromPointer(e.clientX);
    haptics.medium();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateValueFromPointer(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {}
    scaleY.set(1);
    scaleX.set(1);
    sounds.playClick();
    haptics.light();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    let delta = isStepped ? stepSize : (maxValue - minValue) / 20;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = clampAndStep(currentVal - delta);
      setCurrentVal(next);
      if (onChange) onChange(next);
      haptics.light();
      sounds.playClick();
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = clampAndStep(currentVal + delta);
      setCurrentVal(next);
      if (onChange) onChange(next);
      haptics.light();
      sounds.playClick();
    }
  };

  return (
    <div className={`w-full space-y-2 select-none ${className}`}>
      {/* Label and Value Header */}
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white/90 flex items-center gap-1.5">
          {label}
        </span>
        {showValueText && (
          <span className="font-mono font-bold text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded-full border border-purple-500/30 text-[11px]">
            {percentage}%
          </span>
        )}
      </div>

      {/* Elastic Slider Control */}
      <div className="flex items-center gap-3">
        {/* Left Icon */}
        {leftIcon && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => {
              const next = minValue;
              setCurrentVal(next);
              if (onChange) onChange(next);
              haptics.light();
              sounds.playClick();
            }}
            className="p-1.5 rounded-xl hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            title="Mute / Min"
          >
            {leftIcon}
          </motion.button>
        )}

        {/* Track Container */}
        <div
          ref={sliderRef}
          tabIndex={0}
          role="slider"
          aria-valuemin={minValue}
          aria-valuemax={maxValue}
          aria-valuenow={currentVal}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="relative flex-1 h-10 flex items-center cursor-pointer touch-none outline-none group"
        >
          {/* Outer Glass Track Background */}
          <motion.div
            style={{ scaleY, scaleX }}
            className={`w-full h-3.5 rounded-full relative overflow-hidden transition-all duration-200 ${
              isDragging
                ? "bg-black/60 ring-2 ring-purple-400/80 shadow-lg shadow-purple-500/20"
                : isHovered
                ? "bg-black/50 ring-1 ring-white/30"
                : "bg-black/40 ring-1 ring-white/10"
            }`}
          >
            {/* Filled Glow Progress Bar */}
            <motion.div
              className="h-full bg-gradient-to-r from-purple-600 via-indigo-500 to-pink-500 relative rounded-full"
              style={{ width: `${percentage}%` }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            >
              {/* Internal Shimmer / Glow Light */}
              <div className="absolute inset-0 bg-gradient-to-t from-transparent via-white/20 to-white/40 rounded-full" />
            </motion.div>
          </motion.div>

          {/* Elastic Glow Thumb Handle */}
          <motion.div
            className="absolute top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `calc(${percentage}% - 12px)` }}
            animate={{
              scale: isDragging ? 1.3 : isHovered ? 1.15 : 1,
            }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
          >
            <div className="w-6 h-6 rounded-full bg-white shadow-xl shadow-purple-500/50 flex items-center justify-center border-2 border-purple-500 relative">
              <div className="w-2 h-2 rounded-full bg-purple-600" />
              {/* Elastic Pulse Ring when dragging */}
              {isDragging && (
                <motion.div
                  initial={{ scale: 1, opacity: 0.8 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  className="absolute inset-0 rounded-full bg-purple-400/50"
                />
              )}
            </div>
          </motion.div>
        </div>

        {/* Right Icon */}
        {rightIcon && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => {
              const next = maxValue;
              setCurrentVal(next);
              if (onChange) onChange(next);
              haptics.medium();
              sounds.playClick();
            }}
            className="p-1.5 rounded-xl hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            title="Max Volume"
          >
            {rightIcon}
          </motion.button>
        )}
      </div>
    </div>
  );
}

export default ElasticSlider;
