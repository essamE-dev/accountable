import { vi } from "vitest";

/** Pretends to be a device in light or dark mode. The function it returns changes the setting. */
export function fakeDevice(startsDark: boolean) {
  let dark = startsDark;
  const listeners = new Set<() => void>();
  const media = {
    get matches() {
      return dark;
    },
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
  };
  vi.stubGlobal("matchMedia", (query: string) => {
    if (query !== "(prefers-color-scheme: dark)") throw new Error(`Unexpected query: ${query}`);
    return media;
  });
  return (nowDark: boolean) => {
    dark = nowDark;
    for (const listener of listeners) listener();
  };
}
