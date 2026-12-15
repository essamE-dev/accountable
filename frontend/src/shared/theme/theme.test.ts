import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeDevice } from "@/test/device";
import {
  THEME_ATTRIBUTE,
  THEME_KEY,
  applyTheme,
  followDevice,
  readTheme,
  saveTheme,
  useTheme,
} from "./theme";

const root = document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  root.removeAttribute(THEME_ATTRIBUTE);
});

/** As when site data is blocked: every read and write throws. */
function blockStorage() {
  const blocked = () => {
    throw new DOMException("The operation is insecure.", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
}

const expectDark = () => expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("dark");
const expectLight = () => expect(root.hasAttribute(THEME_ATTRIBUTE)).toBe(false);

describe("readTheme", () => {
  it("is light with nothing saved, whatever the device is set to", () => {
    fakeDevice(true);
    expect(readTheme()).toBe("light");
  });

  it("is light with an unknown value saved", () => {
    localStorage.setItem(THEME_KEY, "sepia");
    expect(readTheme()).toBe("light");
  });

  it("is light when storage is blocked", () => {
    localStorage.setItem(THEME_KEY, "dark");
    blockStorage();
    expect(readTheme()).toBe("light");
  });

  it("still counts a choice of dark made with the old sidebar switch (C11)", () => {
    localStorage.setItem("accountable-mode", "dark");
    expect(readTheme()).toBe("dark");
  });
});

describe("saveTheme", () => {
  it.each(["light", "dark", "system"] as const)("remembers %s", (choice) => {
    saveTheme(choice);
    expect(readTheme()).toBe(choice);
  });

  it("doesn't throw when storage is blocked", () => {
    blockStorage();
    expect(() => saveTheme("dark")).not.toThrow();
  });
});

describe("applyTheme", () => {
  it("sets and removes data-theme on <html>", () => {
    applyTheme("dark");
    expectDark();
    applyTheme("light");
    expectLight();
  });

  it("uses the device's setting for System", () => {
    fakeDevice(true);
    applyTheme("system");
    expectDark();
    fakeDevice(false);
    applyTheme("system");
    expectLight();
  });
});

describe("followDevice", () => {
  it("changes with the device while System is chosen", () => {
    const setDevice = fakeDevice(false);
    saveTheme("system");
    followDevice();
    setDevice(true);
    expectDark();
    setDevice(false);
    expectLight();
  });

  it("leaves Light and Dark alone", () => {
    const setDevice = fakeDevice(false);
    followDevice();
    saveTheme("light");
    setDevice(true);
    expectLight();
    saveTheme("dark");
    applyTheme("dark");
    setDevice(false);
    expectDark();
  });
});

describe("useTheme", () => {
  it("starts from the saved choice, then applies and saves a change", () => {
    localStorage.setItem(THEME_KEY, "dark");
    const { result } = renderHook(() => useTheme());
    expect(result.current[0]).toBe("dark");

    act(() => result.current[1]("light"));
    expect(result.current[0]).toBe("light");
    expectLight();
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("still switches when storage is blocked", () => {
    blockStorage();
    const { result } = renderHook(() => useTheme());
    act(() => result.current[1]("dark"));
    expect(result.current[0]).toBe("dark");
    expectDark();
  });
});

describe("index.html's inline script", () => {
  const indexHtml = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../../index.html",
  );
  const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync(indexHtml, "utf8"))?.[1] ?? "";
  // Runs it as the browser does, before the app's own code.
  const runScript = () => new Function(script)();
  const result = (run: () => void) => {
    root.removeAttribute(THEME_ATTRIBUTE);
    run();
    return root.getAttribute(THEME_ATTRIBUTE);
  };

  it.each([
    ["light", false, null],
    ["light", true, null],
    ["dark", false, "dark"],
    ["dark", true, "dark"],
    ["system", false, null],
    ["system", true, "dark"],
  ] as const)(
    "agrees with theme.ts on %s when the device being dark is %s",
    (choice, dark, want) => {
      fakeDevice(dark);
      saveTheme(choice);
      expect(result(runScript)).toBe(want);
      expect(result(() => applyTheme(readTheme()))).toBe(want);
    },
  );

  it("stays light without throwing when storage is blocked", () => {
    blockStorage();
    expect(runScript).not.toThrow();
    expectLight();
  });
});
