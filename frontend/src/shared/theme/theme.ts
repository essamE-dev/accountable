import { useState } from "react";

export type Mode = "light" | "dark";

// index.html reads the same key and sets the same attribute before the first paint,
// so a saved dark mode never flashes light (spec C11). theme.test.ts keeps them in step.
export const MODE_KEY = "accountable-mode";
export const MODE_ATTRIBUTE = "data-theme";

/** The saved mode. Light unless dark was chosen, including when storage is blocked. */
export function readMode(): Mode {
  try {
    return localStorage.getItem(MODE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Saves the choice. If storage is blocked, the mode still applies until the next reload. */
export function saveMode(mode: Mode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Nothing to do: there's nowhere else to keep it.
  }
}

/** Switches the whole app's colours, through the dark block in tokens.css. */
export function applyMode(mode: Mode): void {
  const root = document.documentElement;
  if (mode === "dark") root.setAttribute(MODE_ATTRIBUTE, "dark");
  else root.removeAttribute(MODE_ATTRIBUTE);
}

/** The current mode, and a setter that applies and saves it. */
export function useMode(): [Mode, (mode: Mode) => void] {
  const [mode, setModeState] = useState<Mode>(readMode);
  const setMode = (next: Mode) => {
    applyMode(next);
    saveMode(next);
    setModeState(next);
  };
  return [mode, setMode];
}
