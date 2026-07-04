import { useState, useEffect } from "react";

export function useScreenSize() {
  const [width,  setWidth]  = useState(() => window.innerWidth);
  const [height, setHeight] = useState(() => window.innerHeight);

  useEffect(() => {
    const handler = () => {
      setWidth(window.innerWidth);
      setHeight(window.innerHeight);
    };
    window.addEventListener("resize", handler, { passive: true });
    return () => window.removeEventListener("resize", handler);
  }, []);

  return { width, height };
}

// ─── Nav config ───────────────────────────────────────────────────────────────

export interface NavConfig {
  iconSize:   number;
  labelClass: string;
  itemClass:  string;
}

export function getNavConfig(width: number): NavConfig {
  if (width < 360) return { iconSize: 18, labelClass: "text-[9px]",  itemClass: "py-1.5 px-0.5 gap-0"   };
  if (width < 390) return { iconSize: 20, labelClass: "text-[10px]", itemClass: "py-2 px-1 gap-0.5"     };
  if (width < 430) return { iconSize: 22, labelClass: "text-[11px]", itemClass: "py-2 px-1.5 gap-1"     };
  return             { iconSize: 24, labelClass: "text-xs",    itemClass: "py-2.5 px-2 gap-1"  };
}

// ─── Sheet config ─────────────────────────────────────────────────────────────

export interface SheetConfig {
  maxHeight:     string;
  padding:       string;
  titleSize:     string;
  borderRadius:  string;
  handleWidth:   string;
  buttonPadding: string;
  fontSize:      string;
  inputPadding:  string;
}

export function getSheetConfig(width: number, _height: number): SheetConfig {
  if (width < 360) return {
    maxHeight:     "92vh",
    padding:       "p-3",
    titleSize:     "text-base",
    borderRadius:  "rounded-t-2xl",
    handleWidth:   "w-8",
    buttonPadding: "py-3",
    fontSize:      "text-sm",
    inputPadding:  "px-3 py-2",
  };
  if (width < 390) return {
    maxHeight:     "90vh",
    padding:       "p-4",
    titleSize:     "text-lg",
    borderRadius:  "rounded-t-2xl",
    handleWidth:   "w-9",
    buttonPadding: "py-3",
    fontSize:      "text-sm",
    inputPadding:  "px-3 py-2.5",
  };
  if (width < 430) return {
    maxHeight:     "88vh",
    padding:       "p-5",
    titleSize:     "text-lg",
    borderRadius:  "rounded-t-3xl",
    handleWidth:   "w-10",
    buttonPadding: "py-3.5",
    fontSize:      "text-sm",
    inputPadding:  "px-4 py-2.5",
  };
  return {
    maxHeight:     "85vh",
    padding:       "p-6",
    titleSize:     "text-xl",
    borderRadius:  "rounded-t-3xl",
    handleWidth:   "w-12",
    buttonPadding: "py-4",
    fontSize:      "text-base",
    inputPadding:  "px-4 py-3",
  };
}
