import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Person } from "@/shared/api/types";
import { THEME_ATTRIBUTE, THEME_KEY } from "@/shared/theme/theme";
import {
  dashboard,
  fakeApi,
  lists,
  me,
  renderApp,
  renderSignedOut,
  signInRoutes,
} from "@/test/app";
import { fakeDevice } from "@/test/device";
import { LOCAL_TOKEN_KEY } from "./localAuth";

const root = document.documentElement;

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  root.removeAttribute(THEME_ATTRIBUTE);
});

const button = () => screen.getByRole("button", { name: /^Your menu/ });
const menu = () => screen.queryByRole("menu");
const item = (name: string) => within(screen.getByRole("menu")).getByText(name).closest("button")!;

async function openApp(person: Person = me) {
  fakeApi({ ...lists, "GET /dashboard": dashboard });
  renderApp("/", { person });
  await screen.findByRole("heading", { name: "Dashboard" });
  return userEvent.setup({ delay: null });
}

async function openMenu(person?: Person) {
  const user = await openApp(person);
  await user.click(button());
  return user;
}

describe("your details in the menu (UI-21)", () => {
  it("shows your initials on a button named for you, and your name and email inside", async () => {
    await openMenu();
    expect(button()).toHaveTextContent("MT");
    expect(button()).toHaveAccessibleName("Your menu, Maya Torres");
    const bar = within(screen.getByRole("banner"));
    expect(bar.getByText("Maya Torres")).toBeInTheDocument();
    expect(bar.getByText("maya.torres@example.com")).toBeInTheDocument();
  });

  it("shows the email alone, once, if you have no name", async () => {
    await openMenu({ ...me, name: null, initials: "M" });
    expect(button()).toHaveAccessibleName("Your menu, maya.torres@example.com");
    expect(screen.getAllByText("maya.torres@example.com")).toHaveLength(1);
  });
});

describe("using the menu (UI-21)", () => {
  it.each(["{Enter}", " ", "{ArrowDown}"])("opens from the keyboard with '%s'", async (key) => {
    const user = await openApp();
    button().focus();
    expect(button()).toHaveAttribute("aria-expanded", "false");
    await user.keyboard(key);
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(item("Light")).toHaveFocus();
  });

  it("moves through the items with the arrow keys, and round the ends", async () => {
    const user = await openMenu();
    for (const name of ["Dark", "System", "Sign out", "Light"]) {
      await user.keyboard("{ArrowDown}");
      expect(item(name)).toHaveFocus();
    }
    await user.keyboard("{ArrowUp}");
    expect(item("Sign out")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(item("Light")).toHaveFocus();
    await user.keyboard("{End}");
    expect(item("Sign out")).toHaveFocus();
  });

  it("closes with Escape and goes back to the button", async () => {
    const user = await openMenu();
    await user.keyboard("{Escape}");
    expect(menu()).not.toBeInTheDocument();
    expect(button()).toHaveFocus();
  });

  it("closes with Escape wherever the focus is in it", async () => {
    const user = await openMenu();
    await user.click(screen.getByText("maya.torres@example.com"));
    await user.keyboard("{Escape}");
    expect(menu()).not.toBeInTheDocument();

    await user.click(button());
    button().focus();
    await user.keyboard("{Escape}");
    expect(menu()).not.toBeInTheDocument();
  });

  it("closes with a click outside, with Tab, or with the button again", async () => {
    const user = await openMenu();
    await user.click(screen.getByRole("heading", { name: "Dashboard" }));
    expect(menu()).not.toBeInTheDocument();

    await user.click(button());
    await user.tab();
    expect(menu()).not.toBeInTheDocument();

    await user.click(button());
    await user.click(button());
    expect(menu()).not.toBeInTheDocument();
  });

  it("stays open when you click your name or email, so they can be copied", async () => {
    const user = await openMenu();
    await user.click(screen.getByText("maya.torres@example.com"));
    expect(menu()).toBeInTheDocument();
  });
});

describe("choosing a theme (UI-25)", () => {
  it("ticks the current one, and changes the app at once", async () => {
    fakeDevice(true);
    const user = await openMenu();
    const themes = within(screen.getByRole("group", { name: "Theme" }));
    const ticked = () =>
      themes
        .getAllByRole("menuitemradio")
        .filter((theme) => theme.getAttribute("aria-checked") === "true");
    expect(ticked()).toEqual([item("Light")]);
    expect(item("Light").querySelector("svg")).toBeVisible();

    await user.click(item("Dark"));
    expect(ticked()).toEqual([item("Dark")]);
    expect(root).toHaveAttribute(THEME_ATTRIBUTE, "dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");

    await user.click(item("Light"));
    expect(root).not.toHaveAttribute(THEME_ATTRIBUTE);

    await user.keyboard("{End}{ArrowUp}{Enter}");
    expect(ticked()).toEqual([item("System")]);
    expect(root).toHaveAttribute(THEME_ATTRIBUTE, "dark");
  });
});

describe("Sign out", () => {
  it("shows the sign-in screen, and keeps the theme", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "token");
    localStorage.setItem(THEME_KEY, "dark");
    fakeApi({ ...lists, "GET /dashboard": dashboard, ...signInRoutes });
    renderSignedOut("/");
    await screen.findByRole("heading", { name: "Dashboard" });
    const user = userEvent.setup({ delay: null });
    await user.click(button());
    await user.click(item("Sign out"));
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(localStorage.getItem(LOCAL_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
  });
});
