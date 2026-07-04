import { useState, useEffect } from "react";
import { companionManager, type CompanionType, type AssistantState, type AnimLevel } from "../utils/aiCompanion";
import { MaleAssistant } from "./companions/MaleAssistant";
import { FemaleAssistant } from "./companions/FemaleAssistant";
import { RobotAssistant } from "./companions/RobotAssistant";
import { MinimalAssistant } from "./companions/MinimalAssistant";

interface AICompanionProps {
  state: AssistantState;
  message?: string;
  animLevel?: AnimLevel;
  pinFilled?: number;
  compact?: boolean;
  className?: string;
}

export function AICompanion({
  state,
  message,
  animLevel = "high",
  pinFilled = 0,
  compact = false,
  className = "",
}: AICompanionProps) {
  const [companionType, setCompanionType] = useState<CompanionType>(companionManager.getCompanion());

  useEffect(() => {
    // Listen for companion type changes
    const handleCompanionChange = (e: CustomEvent<CompanionType>) => {
      setCompanionType(e.detail);
    };

    window.addEventListener("companion-changed", handleCompanionChange as EventListener);
    return () => {
      window.removeEventListener("companion-changed", handleCompanionChange as EventListener);
    };
  }, []);

  // Don't render if companion is set to none
  if (companionType === "none") {
    return null;
  }

  const commonProps = {
    state,
    message,
    animLevel,
    pinFilled,
    compact,
    className,
  };

  switch (companionType) {
    case "male":
      return <MaleAssistant {...commonProps} />;
    case "female":
      return <FemaleAssistant {...commonProps} />;
    case "robot":
      return <RobotAssistant {...commonProps} />;
    case "minimal":
      return <MinimalAssistant {...commonProps} />;
    default:
      return <MaleAssistant {...commonProps} />;
  }
}
