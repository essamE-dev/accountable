import { Check, LogOut } from "lucide-react";
import { type FocusEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { THEMES, type Theme, useTheme } from "@/shared/theme/theme";
import { useSession } from "./session";
import "./UserMenu.css";

const THEME_NAMES: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

/** The round initials button at the right of the top bar, and the menu it opens (spec UI-21). */
export function UserMenu() {
  const { person, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useTheme();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const items = () => [...(menu.current?.querySelectorAll("button") ?? [])];

  useEffect(() => {
    if (open) items()[0]?.focus();
  }, [open]);

  function onKeyDown(event: KeyboardEvent) {
    const all = items();
    const current = all.findIndex((item) => item === document.activeElement);
    const focus = (index: number) => all[(index + all.length) % all.length].focus();
    const actions: Record<string, () => void> = {
      ArrowDown: () => focus(current + 1),
      ArrowUp: () => focus(Math.max(current, 0) - 1),
      Home: () => focus(0),
      End: () => focus(-1),
      Escape: () => {
        setOpen(false);
        button.current?.focus();
      },
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  function onButtonKeyDown(event: KeyboardEvent) {
    if (open) return onKeyDown(event);
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    setOpen(true);
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <div className="user-menu" onBlur={onBlur}>
      <button
        ref={button}
        type="button"
        className="initials"
        aria-label={`Your menu, ${person.name ?? person.email}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={onButtonKeyDown}
      >
        {person.initials}
      </button>
      {open ? (
        // Takes the focus itself, so that a click on your name or email doesn't close it
        <div className="user-panel" role="presentation" tabIndex={-1} onKeyDown={onKeyDown}>
          <div className="user-details">
            {person.name ? <p className="user-name">{person.name}</p> : null}
            <p>{person.email}</p>
          </div>
          <div ref={menu} role="menu" tabIndex={-1} aria-label="Your menu">
            <div role="group" aria-label="Theme">
              <div className="user-heading" aria-hidden="true">
                Theme
              </div>
              {THEMES.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  role="menuitemradio"
                  aria-checked={choice === theme}
                  tabIndex={-1}
                  onMouseEnter={(event) => event.currentTarget.focus()}
                  onClick={() => setTheme(choice)}
                >
                  {THEME_NAMES[choice]}
                  {choice === theme ? <Check size={16} aria-hidden="true" /> : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              role="menuitem"
              className="user-sign-out"
              tabIndex={-1}
              onMouseEnter={(event) => event.currentTarget.focus()}
              onClick={signOut}
            >
              Sign out
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
