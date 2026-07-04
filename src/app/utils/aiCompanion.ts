// AI Companion Manager
// Handles companion selection, persistence, and retrieval

export type CompanionType = "male" | "female" | "robot" | "minimal" | "none";

export type AssistantState =
  | "idle"
  | "curious"
  | "attentive"
  | "hiding"
  | "watching"
  | "excited"
  | "anticipating"
  | "success"
  | "celebrating"
  | "confused"
  | "concerned"
  | "waving"
  | "thinking"
  | "processing";

export type AnimLevel = "off" | "balanced" | "high";

const STORAGE_KEY = "ai_companion_type";
const DEFAULT_COMPANION: CompanionType = "male";

export const companionManager = {
  getCompanion(): CompanionType {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && this.isValidCompanion(stored)) {
        return stored as CompanionType;
      }
      return DEFAULT_COMPANION;
    } catch {
      return DEFAULT_COMPANION;
    }
  },

  setCompanion(type: CompanionType): void {
    try {
      localStorage.setItem(STORAGE_KEY, type);
      // Dispatch event for other components to listen
      window.dispatchEvent(new CustomEvent("companion-changed", { detail: type }));
    } catch (error) {
      console.error("Failed to save companion preference:", error);
    }
  },

  isValidCompanion(value: string): boolean {
    return ["male", "female", "robot", "minimal", "none"].includes(value);
  },

  getCompanionInfo(type: CompanionType) {
    const info = {
      male: {
        name: "Alex",
        description: "Your friendly AI assistant",
        icon: "👨‍💼",
      },
      female: {
        name: "Aria",
        description: "Your helpful AI companion",
        icon: "👩‍💼",
      },
      robot: {
        name: "Cypher",
        description: "Your AI robot assistant",
        icon: "🤖",
      },
      minimal: {
        name: "Dot",
        description: "Minimal AI presence",
        icon: "⚫",
      },
      none: {
        name: "None",
        description: "No AI companion",
        icon: "➖",
      },
    };
    return info[type];
  },
};
