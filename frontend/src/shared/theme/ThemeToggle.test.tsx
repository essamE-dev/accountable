import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MODE_ATTRIBUTE, MODE_KEY } from "./theme";
import { ThemeToggle } from "./ThemeToggle";

const root = document.documentElement;
const darkModeSwitch = () => screen.getByRole("switch", { name: "Dark mode" });

afterEach(() => {
  localStorage.clear();
  root.removeAttribute(MODE_ATTRIBUTE);
});

function expectDark() {
  expect(darkModeSwitch()).toHaveAttribute("aria-checked", "true");
  expect(root).toHaveAttribute(MODE_ATTRIBUTE, "dark");
  expect(localStorage.getItem(MODE_KEY)).toBe("dark");
}

describe("ThemeToggle", () => {
  it("is a Dark mode switch, off in light mode", () => {
    render(<ThemeToggle />);
    expect(darkModeSwitch()).toHaveAttribute("aria-checked", "false");
    expect(root).not.toHaveAttribute(MODE_ATTRIBUTE);
  });

  it("turns dark mode on with a click, saves it, and turns it off with another", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(darkModeSwitch());
    expectDark();

    await user.click(darkModeSwitch());
    expect(darkModeSwitch()).toHaveAttribute("aria-checked", "false");
    expect(root).not.toHaveAttribute(MODE_ATTRIBUTE);
    expect(localStorage.getItem(MODE_KEY)).toBe("light");
  });

  it.each(["{Enter}", "[Space]"])("switches from the keyboard with %s", async (key) => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.tab();
    expect(darkModeSwitch()).toHaveFocus();
    await user.keyboard(key);
    expectDark();
  });

  it("starts on when dark is saved", () => {
    localStorage.setItem(MODE_KEY, "dark");
    root.setAttribute(MODE_ATTRIBUTE, "dark");
    render(<ThemeToggle />);
    expectDark();
  });
});
