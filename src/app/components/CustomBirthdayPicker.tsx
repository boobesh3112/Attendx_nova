import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calendar as CalendarIcon, Cake, X, ChevronLeft, ChevronRight, Check, Sparkles, RefreshCw } from "lucide-react";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";

interface CustomBirthdayPickerProps {
  value: string; // "MM-DD" or "YYYY-MM-DD"
  onChange: (value: string) => void;
  label?: string;
  error?: string;
}

const MONTHS = [
  { name: "January", short: "Jan", days: 31 },
  { name: "February", short: "Feb", days: 29 },
  { name: "March", short: "Mar", days: 31 },
  { name: "April", short: "Apr", days: 30 },
  { name: "May", short: "May", days: 31 },
  { name: "June", short: "Jun", days: 30 },
  { name: "July", short: "Jul", days: 31 },
  { name: "August", short: "Aug", days: 31 },
  { name: "September", short: "Sep", days: 30 },
  { name: "October", short: "Oct", days: 31 },
  { name: "November", short: "Nov", days: 30 },
  { name: "December", short: "Dec", days: 31 },
];

export const CustomBirthdayPicker: React.FC<CustomBirthdayPickerProps> = ({
  value,
  onChange,
  label = "Date of Birth (Birthday)",
  error,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  // Parse existing value
  const parsedDate = useMemo(() => {
    if (!value) return { month: 6, day: 16, year: "" }; // default July 16
    const parts = value.split("-");
    if (parts.length === 3) {
      // YYYY-MM-DD
      const y = parts[0];
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return { month: isNaN(m) ? 6 : m, day: isNaN(d) ? 16 : d, year: y };
    } else if (parts.length === 2) {
      // MM-DD
      const m = parseInt(parts[0], 10) - 1;
      const d = parseInt(parts[1], 10);
      return { month: isNaN(m) ? 6 : m, day: isNaN(d) ? 16 : d, year: "" };
    }
    return { month: 6, day: 16, year: "" };
  }, [value]);

  const [selectedMonth, setSelectedMonth] = useState<number>(parsedDate.month);
  const [selectedDay, setSelectedDay] = useState<number>(parsedDate.day);
  const [includeYear, setIncludeYear] = useState<boolean>(!!parsedDate.year);
  const [selectedYear, setSelectedYear] = useState<string>(parsedDate.year || "2004");
  const [viewMode, setViewMode] = useState<"day" | "month">("day");

  const openPicker = () => {
    setSelectedMonth(parsedDate.month);
    setSelectedDay(parsedDate.day);
    setIncludeYear(!!parsedDate.year);
    setSelectedYear(parsedDate.year || "2004");
    setIsOpen(true);
    sounds.playClick();
    haptics.light();
  };

  const closePicker = () => {
    setIsOpen(false);
  };

  const handleConfirm = () => {
    const mm = String(selectedMonth + 1).padStart(2, "0");
    const dd = String(selectedDay).padStart(2, "0");
    let result = `${mm}-${dd}`;
    if (includeYear && selectedYear) {
      result = `${selectedYear}-${mm}-${dd}`;
    }
    onChange(result);
    sounds.playSuccess();
    haptics.success();
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    sounds.playClick();
    haptics.light();
  };

  // Get max days for currently selected month
  const maxDays = useMemo(() => {
    if (selectedMonth === 1) {
      // February
      if (includeYear && selectedYear) {
        const y = parseInt(selectedYear, 10);
        if (!isNaN(y) && ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0)) {
          return 29;
        }
        return 28;
      }
      return 29;
    }
    return MONTHS[selectedMonth]?.days || 31;
  }, [selectedMonth, includeYear, selectedYear]);

  // Adjust day if month changed and day > maxDays
  const handleMonthChange = (mIdx: number) => {
    setSelectedMonth(mIdx);
    const mMax = mIdx === 1 ? 29 : MONTHS[mIdx].days;
    if (selectedDay > mMax) {
      setSelectedDay(mMax);
    }
    setViewMode("day");
    sounds.playClick();
    haptics.light();
  };

  // Format value for display button
  const displayString = useMemo(() => {
    if (!value) return null;
    const mName = MONTHS[parsedDate.month]?.name || "";
    if (parsedDate.year) {
      return `${mName} ${parsedDate.day}, ${parsedDate.year}`;
    }
    return `${mName} ${parsedDate.day}`;
  }, [value, parsedDate]);

  // Years option range (1985 - 2018)
  const yearsList = useMemo(() => {
    const list = [];
    const currentY = new Date().getFullYear();
    for (let y = currentY - 8; y >= 1985; y--) {
      list.push(String(y));
    }
    return list;
  }, []);

  return (
    <div className="w-full">
      {label && (
        <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest flex items-center gap-1.5">
          <Cake size={13} className="text-pink-400" />
          {label}
        </label>
      )}

      {/* Field Box Input Trigger */}
      <div
        onClick={openPicker}
        className={`w-full px-3.5 py-3 rounded-xl glass border transition-all cursor-pointer flex items-center justify-between group ${
          error
            ? "border-red-500/50 bg-red-500/10"
            : value
            ? "border-purple-500/40 bg-purple-500/10 hover:bg-purple-500/20"
            : "border-white/10 hover:border-white/20 hover:bg-white/5"
        }`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${
              value ? "bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-md shadow-pink-500/20" : "bg-white/10 text-white/60"
            }`}
          >
            <Cake size={16} />
          </div>

          <div className="flex flex-col text-left">
            {value ? (
              <>
                <span className="text-white text-sm font-medium flex items-center gap-1.5">
                  {displayString}
                  <span className="text-pink-300/80 text-xs font-mono bg-pink-500/20 px-1.5 py-0.5 rounded">
                    {value}
                  </span>
                </span>
                <span className="text-white/40 text-[10px]">Tap to change date</span>
              </>
            ) : (
              <>
                <span className="text-white/40 text-sm">Tap to pick birthday</span>
                <span className="text-white/30 text-[10px]">Custom Month & Day picker</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
              title="Clear birthday"
            >
              <X size={14} />
            </button>
          )}
          <div className="p-1 text-white/40 group-hover:text-purple-300 transition-colors">
            <CalendarIcon size={16} />
          </div>
        </div>
      </div>

      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}

      {/* Custom Day Picker Modal Popover */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closePicker}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[70] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-3xl p-5 max-w-sm w-full border border-white/20 shadow-2xl relative overflow-hidden"
            >
              {/* Background Accent Glow */}
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-pink-500/20 rounded-full blur-2xl pointer-events-none" />

              {/* Header */}
              <div className="flex items-center justify-between mb-4 relative z-10">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-pink-500/30">
                    <Cake size={18} />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-base flex items-center gap-1.5">
                      Select Birthday
                    </h3>
                    <p className="text-white/50 text-xs">Custom Day & Month Picker</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closePicker}
                  className="p-1.5 rounded-xl glass text-white/70 hover:text-white hover:bg-white/20 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Selected Date Preview Header Banner */}
              <div className="glass-card rounded-2xl p-3 mb-4 text-center border border-purple-500/30 bg-purple-500/10 relative z-10">
                <span className="text-xs uppercase tracking-wider text-purple-300 font-semibold block mb-0.5">
                  Picked Date
                </span>
                <span className="text-xl font-bold text-white flex items-center justify-center gap-2">
                  🎂 {MONTHS[selectedMonth]?.name} {selectedDay}
                  {includeYear && selectedYear ? `, ${selectedYear}` : ""}
                </span>
              </div>

              {/* Month Selector Navigation Bar */}
              <div className="flex items-center justify-between mb-3 bg-white/5 p-1.5 rounded-xl border border-white/10 relative z-10">
                <button
                  type="button"
                  onClick={() =>
                    handleMonthChange((selectedMonth - 1 + 12) % 12)
                  }
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "month" ? "day" : "month")}
                  className="text-white font-semibold text-sm px-3 py-1 rounded-lg hover:bg-white/10 flex items-center gap-1.5 transition-colors"
                >
                  <span>{MONTHS[selectedMonth]?.name}</span>
                  <span className="text-xs text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full">
                    Change Month
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMonthChange((selectedMonth + 1) % 12)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* View Mode 1: Month Grid Picker */}
              {viewMode === "month" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="grid grid-cols-3 gap-2 mb-4 relative z-10"
                >
                  {MONTHS.map((m, idx) => {
                    const isSel = selectedMonth === idx;
                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => handleMonthChange(idx)}
                        className={`py-2.5 px-2 rounded-xl text-xs font-semibold transition-all flex flex-col items-center gap-0.5 ${
                          isSel
                            ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30 scale-105"
                            : "glass text-white/80 hover:bg-white/15 hover:text-white"
                        }`}
                      >
                        <span>{m.short}</span>
                        <span className="text-[10px] opacity-60 font-normal">
                          {m.name}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}

              {/* View Mode 2: Days Grid Picker */}
              {viewMode === "day" && (
                <div className="mb-4 relative z-10">
                  <p className="text-white/50 text-xs mb-2 text-center">
                    Select Day of {MONTHS[selectedMonth]?.name}
                  </p>
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => {
                      const isSel = selectedDay === d;
                      return (
                        <motion.button
                          key={d}
                          whileTap={{ scale: 0.9 }}
                          type="button"
                          onClick={() => {
                            setSelectedDay(d);
                            sounds.playClick();
                            haptics.light();
                          }}
                          className={`h-9 rounded-xl font-medium text-xs flex items-center justify-center transition-all ${
                            isSel
                              ? "bg-gradient-to-tr from-pink-500 to-purple-600 text-white font-bold ring-2 ring-pink-400 shadow-md shadow-pink-500/40 scale-105"
                              : "glass text-white/90 hover:bg-white/20 hover:text-white"
                          }`}
                        >
                          {d}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Year Toggle & Select */}
              <div className="p-3 glass rounded-2xl mb-4 space-y-2 border border-white/10 relative z-10">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-white/80 flex items-center gap-1.5 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeYear}
                      onChange={(e) => {
                        setIncludeYear(e.target.checked);
                        sounds.playClick();
                      }}
                      className="rounded accent-purple-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Include Birth Year</span>
                  </label>
                  {includeYear && (
                    <span className="text-[11px] text-pink-300 font-mono">
                      {selectedYear}
                    </span>
                  )}
                </div>

                {includeYear && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    className="pt-1"
                  >
                    <select
                      value={selectedYear}
                      onChange={(e) => {
                        setSelectedYear(e.target.value);
                        sounds.playClick();
                      }}
                      className="w-full px-3 py-2 rounded-xl glass text-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-purple-400/50"
                    >
                      {yearsList.map((y) => (
                        <option key={y} value={y} className="bg-gray-900 text-white">
                          Year {y}
                        </option>
                      ))}
                    </select>
                  </motion.div>
                )}
              </div>

              {/* Modal Actions Footer */}
              <div className="grid grid-cols-2 gap-2 relative z-10">
                <button
                  type="button"
                  onClick={closePicker}
                  className="py-3 glass text-white/80 hover:text-white rounded-xl text-xs font-semibold hover:bg-white/15 transition-all"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleConfirm}
                  className="py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl text-xs font-semibold shadow-lg shadow-purple-500/30 hover:brightness-110 transition-all flex items-center justify-center gap-1.5"
                >
                  <Check size={14} />
                  Confirm Birthday
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CustomBirthdayPicker;
