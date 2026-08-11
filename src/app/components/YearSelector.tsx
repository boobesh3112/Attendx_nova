import React from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Calendar, Sparkles } from "lucide-react";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

export interface YearSelectorProps {
  selectedYear: number;
  onYearChange: (year: number) => void;
  availableYears?: number[];
  variant?: "pills" | "dropdown" | "compact" | "segmented";
  className?: string;
  showQuickNav?: boolean;
  label?: string;
}

const DEFAULT_YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

export function YearSelector({
  selectedYear,
  onYearChange,
  availableYears = DEFAULT_YEARS,
  variant = "compact",
  className = "",
  showQuickNav = true,
  label,
}: YearSelectorProps) {
  const currentIndex = availableYears.indexOf(selectedYear);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < availableYears.length - 1;

  const handleSelectYear = (year: number) => {
    if (year === selectedYear) return;
    sounds.playClick();
    haptics.light();
    onYearChange(year);
  };

  const handlePrev = () => {
    if (canGoPrev) {
      handleSelectYear(availableYears[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (canGoNext) {
      handleSelectYear(availableYears[currentIndex + 1]);
    }
  };

  if (variant === "pills") {
    return (
      <div className={`flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1 ${className}`}>
        {label && (
          <span className="text-white/60 text-xs font-medium mr-1 flex items-center gap-1 whitespace-nowrap">
            <Calendar size={13} /> {label}:
          </span>
        )}
        {availableYears.map((year) => {
          const isSelected = year === selectedYear;
          return (
            <motion.button
              key={year}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => handleSelectYear(year)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                isSelected
                  ? "bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white shadow-md shadow-purple-500/25 ring-1 ring-purple-400/50"
                  : "glass text-white/70 hover:text-white hover:bg-white/15"
              }`}
            >
              {isSelected && <Sparkles size={11} className="text-amber-300 animate-pulse" />}
              <span>{year}</span>
            </motion.button>
          );
        })}
      </div>
    );
  }

  if (variant === "segmented") {
    return (
      <div className={`glass p-1 rounded-2xl border border-white/10 flex items-center gap-1 ${className}`}>
        {availableYears.map((year) => {
          const isSelected = year === selectedYear;
          return (
            <button
              key={year}
              type="button"
              onClick={() => handleSelectYear(year)}
              className={`relative px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-center flex-1 ${
                isSelected ? "text-white" : "text-white/60 hover:text-white"
              }`}
            >
              {isSelected && (
                <motion.div
                  layoutId="yearSelectorSegment"
                  className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl shadow-lg shadow-purple-500/30"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 font-mono">{year}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "dropdown") {
    return (
      <div className={`relative inline-flex items-center gap-2 ${className}`}>
        {showQuickNav && (
          <button
            type="button"
            onClick={handlePrev}
            disabled={!canGoPrev}
            className="p-1.5 glass rounded-xl text-white/70 hover:text-white hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none transition-all"
            title="Previous Year"
          >
            <ChevronLeft size={16} />
          </button>
        )}

        <div className="relative">
          <select
            value={selectedYear}
            onChange={(e) => handleSelectYear(parseInt(e.target.value, 10))}
            className="px-3.5 py-1.5 bg-gradient-to-r from-purple-600/30 via-pink-600/20 to-amber-500/20 border border-purple-400/40 text-purple-200 text-xs font-bold font-mono rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer appearance-none pr-8 shadow-inner"
          >
            {availableYears.map((y) => (
              <option key={y} value={y} className="bg-gray-900 text-white">
                Academic Year {y}
              </option>
            ))}
          </select>
          <Calendar size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-purple-300 pointer-events-none" />
        </div>

        {showQuickNav && (
          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            className="p-1.5 glass rounded-xl text-white/70 hover:text-white hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none transition-all"
            title="Next Year"
          >
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    );
  }

  // Default "compact" variant with arrows and badge
  return (
    <div className={`inline-flex items-center gap-1.5 p-1 glass-strong rounded-2xl border border-white/15 ${className}`}>
      {showQuickNav && (
        <button
          type="button"
          onClick={handlePrev}
          disabled={!canGoPrev}
          className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/15 disabled:opacity-30 transition-all"
          title="Previous Year"
        >
          <ChevronLeft size={15} />
        </button>
      )}

      <div className="relative flex items-center px-1">
        <select
          value={selectedYear}
          onChange={(e) => handleSelectYear(parseInt(e.target.value, 10))}
          className="bg-transparent text-white font-mono font-extrabold text-xs cursor-pointer focus:outline-none py-1 pr-6 pl-1"
        >
          {availableYears.map((y) => (
            <option key={y} value={y} className="bg-gray-900 text-white font-mono">
              {y}
            </option>
          ))}
        </select>
        <span className="absolute right-1 text-purple-300 pointer-events-none font-sans text-[10px]">▼</span>
      </div>

      {showQuickNav && (
        <button
          type="button"
          onClick={handleNext}
          disabled={!canGoNext}
          className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/15 disabled:opacity-30 transition-all"
          title="Next Year"
        >
          <ChevronRight size={15} />
        </button>
      )}
    </div>
  );
}

export default YearSelector;
