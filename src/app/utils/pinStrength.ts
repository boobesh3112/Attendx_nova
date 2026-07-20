// PIN Strength Validator
// Rejects weak PINs and provides strength ratings

const WEAK_PINS = [
  "0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999",
  "1234", "4321", "2345", "5432", "3456", "6543", "4567", "7654", "5678", "8765",
  "6789", "9876", "0123", "3210", "1122", "2211", "1212", "2121", "1010", "0101",
  "1001", "2002", "3003", "4004", "5005", "6006", "7007", "8008", "9009",
];

export type PinStrength = "weak" | "ok" | "strong";

export interface PinValidation {
  isValid: boolean;
  strength: PinStrength | null;
  message: string;
}

export function validatePin(pin: string): PinValidation {
  // Must be exactly 4 digits
  if (pin.length !== 4) {
    return {
      isValid: false,
      strength: null,
      message: "PIN must be 4 digits",
    };
  }

  // Must be all digits
  if (!/^\d{4}$/.test(pin)) {
    return {
      isValid: false,
      strength: null,
      message: "PIN must contain only numbers",
    };
  }

  // Check against weak PIN list
  if (WEAK_PINS.includes(pin)) {
    return {
      isValid: false,
      strength: "weak",
      message: "This PIN is too common. Choose a stronger PIN.",
    };
  }

  // Check for all same digits
  if (new Set(pin).size === 1) {
    return {
      isValid: false,
      strength: "weak",
      message: "Don't use the same digit four times",
    };
  }

  // Calculate strength
  const uniqueDigits = new Set(pin).size;
  const hasSequence = hasConsecutiveSequence(pin);
  const hasPattern = hasRepeatingPattern(pin);

  // Strong: 4 unique digits, no sequences or patterns
  if (uniqueDigits === 4 && !hasSequence && !hasPattern) {
    return {
      isValid: true,
      strength: "strong",
      message: "Strong PIN",
    };
  }

  // OK: At least 3 unique digits, acceptable patterns
  if (uniqueDigits >= 3 && !hasSequence) {
    return {
      isValid: true,
      strength: "ok",
      message: "Acceptable PIN",
    };
  }

  // Weak: Sequential or patterned
  if (hasSequence) {
    return {
      isValid: false,
      strength: "weak",
      message: "Avoid sequential numbers",
    };
  }

  // Default to OK if it passes basic checks
  return {
    isValid: true,
    strength: "ok",
    message: "Acceptable PIN",
  };
}

function hasConsecutiveSequence(pin: string): boolean {
  const digits = pin.split("").map(Number);

  // Check ascending sequence (e.g., 1234, 5678)
  let isAscending = true;
  for (let i = 1; i < digits.length; i++) {
    if (digits[i] !== digits[i - 1] + 1) {
      isAscending = false;
      break;
    }
  }
  if (isAscending) return true;

  // Check descending sequence (e.g., 4321, 8765)
  let isDescending = true;
  for (let i = 1; i < digits.length; i++) {
    if (digits[i] !== digits[i - 1] - 1) {
      isDescending = false;
      break;
    }
  }
  return isDescending;
}

function hasRepeatingPattern(pin: string): boolean {
  // Check for patterns like 1212, 2323, etc.
  const first = pin.substring(0, 2);
  const second = pin.substring(2, 4);
  return first === second;
}

export function getPinStrengthColor(strength: PinStrength | null): string {
  switch (strength) {
    case "weak":
      return "text-red-400";
    case "ok":
      return "text-yellow-400";
    case "strong":
      return "text-green-400";
    default:
      return "text-white/50";
  }
}

export function getPinStrengthBg(strength: PinStrength | null): string {
  switch (strength) {
    case "weak":
      return "bg-red-500";
    case "ok":
      return "bg-yellow-500";
    case "strong":
      return "bg-green-500";
    default:
      return "bg-white/20";
  }
}

export function getPinStrengthWidth(strength: PinStrength | null): string {
  switch (strength) {
    case "weak":
      return "33%";
    case "ok":
      return "66%";
    case "strong":
      return "100%";
    default:
      return "0%";
  }
}
