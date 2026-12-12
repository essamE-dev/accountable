import { Moon } from "lucide-react";
import { useMode } from "./theme";

/**
 * Turns dark mode on and off for the whole app (spec UI-17). A switch with a fixed
 * label, so a screen reader says "Dark mode, switch, on" rather than naming the other mode.
 */
export function ThemeToggle() {
  const [mode, setMode] = useMode();
  const dark = mode === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      className="theme-toggle"
      onClick={() => setMode(dark ? "light" : "dark")}
    >
      <Moon size={18} aria-hidden="true" />
      Dark mode
      <span className="switch" aria-hidden="true" />
    </button>
  );
}
