import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MODE_ATTRIBUTE, MODE_KEY, applyMode, readMode, saveMode, useMode } from "./theme";

const root = document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  root.removeAttribute(MODE_ATTRIBUTE);
});

/** As when site data is blocked: every read and write throws. */
function blockStorage() {
  const blocked = () => {
    throw new DOMException("The operation is insecure.", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
}

describe("readMode", () => {
  it("is light with nothing saved", () => {
    expect(readMode()).toBe("light");
  });

  it("is light with an unknown value saved", () => {
    localStorage.setItem(MODE_KEY, "sepia");
    expect(readMode()).toBe("light");
  });

  it("is light when storage is blocked", () => {
    localStorage.setItem(MODE_KEY, "dark");
    blockStorage();
    expect(readMode()).toBe("light");
  });

  it("is dark when dark is saved", () => {
    localStorage.setItem(MODE_KEY, "dark");
    expect(readMode()).toBe("dark");
  });
});

describe("saveMode", () => {
  it("stores the choice", () => {
    saveMode("dark");
    expect(localStorage.getItem(MODE_KEY)).toBe("dark");
    saveMode("light");
    expect(localStorage.getItem(MODE_KEY)).toBe("light");
  });

  it("doesn't throw when storage is blocked", () => {
    blockStorage();
    expect(() => saveMode("dark")).not.toThrow();
  });
});

describe("applyMode", () => {
  it("sets and removes data-theme on <html>", () => {
    applyMode("dark");
    expect(root.getAttribute(MODE_ATTRIBUTE)).toBe("dark");
    applyMode("light");
    expect(root.hasAttribute(MODE_ATTRIBUTE)).toBe(false);
  });
});

describe("useMode", () => {
  it("starts from the saved mode, then applies and saves a change", () => {
    localStorage.setItem(MODE_KEY, "dark");
    const { result } = renderHook(() => useMode());
    expect(result.current[0]).toBe("dark");

    act(() => result.current[1]("light"));
    expect(result.current[0]).toBe("light");
    expect(root.hasAttribute(MODE_ATTRIBUTE)).toBe(false);
    expect(localStorage.getItem(MODE_KEY)).toBe("light");
  });

  it("still switches when storage is blocked", () => {
    blockStorage();
    const { result } = renderHook(() => useMode());
    act(() => result.current[1]("dark"));
    expect(result.current[0]).toBe("dark");
    expect(root.getAttribute(MODE_ATTRIBUTE)).toBe("dark");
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

  it("uses the same storage key and attribute as theme.ts", () => {
    expect(script).toContain(`"${MODE_KEY}"`);
    expect(script).toContain(`"${MODE_ATTRIBUTE}"`);
  });

  it("turns <html> dark when dark is saved", () => {
    saveMode("dark");
    runScript();
    expect(root.getAttribute(MODE_ATTRIBUTE)).toBe("dark");
  });

  it("leaves <html> light when light is saved", () => {
    saveMode("light");
    runScript();
    expect(root.hasAttribute(MODE_ATTRIBUTE)).toBe(false);
  });

  it("stays light without throwing when storage is blocked", () => {
    blockStorage();
    expect(runScript).not.toThrow();
    expect(root.hasAttribute(MODE_ATTRIBUTE)).toBe(false);
  });
});
