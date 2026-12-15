import { useState } from "react";

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

// index.html reads the same key and sets the same attribute before the first paint,
// so a dark page never flashes light (spec C11). theme.test.ts keeps them in step.
export const THEME_KEY = "accountable-mode";
export const THEME_ATTRIBUTE = "data-theme";

const device = () => window.matchMedia("(prefers-color-scheme: dark)");

/** The saved choice. Light until someone chooses, including when storage is blocked. */
export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEMES.find((theme) => theme === saved) ?? "light";
  } catch {
    return "light";
  }
}

/** Saves the choice. If storage is blocked, the theme still applies until the next reload. */
export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Nothing to do: there's nowhere else to keep it.
  }
}

/** Switches the whole app's colours, through the dark block in tokens.css. */
export function applyTheme(theme: Theme): void {
  const dark = theme === "dark" || (theme === "system" && device().matches);
  const root = document.documentElement;
  if (dark) root.setAttribute(THEME_ATTRIBUTE, "dark");
  else root.removeAttribute(THEME_ATTRIBUTE);
}

/** Keeps up with the device's light or dark setting while System is chosen (spec UI-25). */
export function followDevice(): void {
  device().addEventListener("change", () => {
    if (readTheme() === "system") applyTheme("system");
  });
}

/** The current choice, and a setter that applies and saves it. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>(readTheme);
  const setTheme = (next: Theme) => {
    applyTheme(next);
    saveTheme(next);
    setThemeState(next);
  };
  return [theme, setTheme];
}
