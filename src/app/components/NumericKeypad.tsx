import { motion } from "motion/react";
import { Delete } from "lucide-react";
import { AnimatedIcon } from "./AnimatedIcon";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";

interface NumericKeypadProps {
  onNumberPress: (num: string) => void;
  onBackspace: () => void;
  disabled?: boolean;
}

export function NumericKeypad({ onNumberPress, onBackspace, disabled = false }: NumericKeypadProps) {
  const numbers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

  const handlePress = (value: string) => {
    if (disabled) return;

    haptics.light();
    sounds.playClick();

    if (value === "⌫") {
      onBackspace();
    } else if (value !== "") {
      onNumberPress(value);
    }
  };

  return (
    <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
      {numbers.map((num, index) => {
        const isEmpty = num === "";
        const isBackspace = num === "⌫";

        return (
          <motion.button
            key={index}
            onClick={() => handlePress(num)}
            disabled={disabled || isEmpty}
            whileHover={!disabled && !isEmpty ? { scale: 1.05 } : {}}
            whileTap={!disabled && !isEmpty ? { scale: 0.95 } : {}}
            className={`
              relative h-16 rounded-2xl font-bold text-xl
              transition-all duration-200
              ${
                isEmpty
                  ? "invisible"
                  : disabled
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer"
              }
              ${
                isBackspace
                  ? "glass-strong text-white/90 border border-white/20"
                  : "glass text-white border border-white/20"
              }
            `}
            style={{
              background: isEmpty
                ? "transparent"
                : isBackspace
                ? "rgba(239, 68, 68, 0.15)"
                : "rgba(255, 255, 255, 0.08)",
            }}
          >
            {/* Ripple Effect Container */}
            <motion.span
              className="absolute inset-0 rounded-2xl overflow-hidden"
              initial={false}
            >
              <motion.span
                className="absolute inset-0"
                initial={{ scale: 0, opacity: 0.5 }}
                whileTap={!disabled && !isEmpty ? { scale: 2, opacity: 0 } : {}}
                transition={{ duration: 0.4 }}
                style={{
                  background: "radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 70%)",
                  transformOrigin: "center",
                }}
              />
            </motion.span>

            {/* Button Content */}
            <span className="relative z-10 flex items-center justify-center h-full">
              {isBackspace ? (
                <AnimatedIcon icon={Delete} size={24} iconCls="text-red-400" anim="shake" />
              ) : (
                num
              )}
            </span>

            {/* Glow Effect on Press */}
            {!isEmpty && !disabled && (
              <motion.div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                initial={{ opacity: 0 }}
                whileHover={{ opacity: 0.4 }}
                whileTap={{ opacity: 0.6 }}
                transition={{ duration: 0.15 }}
                style={{
                  background: isBackspace
                    ? "radial-gradient(circle, rgba(239,68,68,0.3) 0%, transparent 70%)"
                    : "radial-gradient(circle, rgba(139,92,246,0.3) 0%, transparent 70%)",
                }}
              />
            )}

            {/* Border Pulse on Hover */}
            {!isEmpty && !disabled && (
              <motion.div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                initial={{ opacity: 0, scale: 1 }}
                whileHover={{
                  opacity: [0, 0.6, 0],
                  scale: [1, 1.02, 1],
                }}
                transition={{
                  duration: 0.6,
                  repeat: Infinity,
                  repeatDelay: 0.3,
                }}
                style={{
                  border: "2px solid",
                  borderColor: isBackspace
                    ? "rgba(239, 68, 68, 0.5)"
                    : "rgba(139, 92, 246, 0.5)",
                }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
