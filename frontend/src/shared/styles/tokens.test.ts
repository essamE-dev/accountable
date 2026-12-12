import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// WCAG AA: normal text needs 4.5:1, bold or large text 3:1 (spec C2 and C12).
const NORMAL_TEXT = 4.5;
const BOLD_TEXT = 3;
// WCAG 1.4.11: what shows a control's state needs 3:1 against what's next to it.
const NON_TEXT = 3;

const here = path.dirname(fileURLToPath(import.meta.url));
const css = readFileSync(path.join(here, "tokens.css"), "utf8");

type Tokens = Record<string, string>;
type Rgba = [number, number, number, number];

/** The custom properties declared in one rule of tokens.css. */
function declared(selector: string): Tokens {
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} in tokens.css`).toBeGreaterThanOrEqual(0);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

const lightBlock = declared(":root");
const darkBlock = declared(':root[data-theme="dark"]');
const MODES: Record<"light" | "dark", Tokens> = {
  light: lightBlock,
  dark: { ...lightBlock, ...darkBlock },
};

function resolve(tokens: Tokens, value: string): string {
  const reference = /^var\((--[\w-]+)\)$/.exec(value);
  return reference ? resolve(tokens, tokens[reference[1]]) : value;
}

function parseColour(value: string): Rgba {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (hex) return [...hex.slice(1).map((h) => parseInt(h, 16)), 1] as Rgba;
  const rgba = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(value);
  if (rgba) return rgba.slice(1).map(Number) as Rgba;
  throw new Error(`Not a colour: ${value}`);
}

/** A token's colour, laid over the given backgrounds (outermost last) when it's see-through. */
function colour(tokens: Tokens, name: string, ...under: string[]): Rgba {
  const [r, g, b, a] = parseColour(resolve(tokens, tokens[name]));
  if (a === 1) return [r, g, b, 1];
  const [below, ...rest] = under;
  expect(below, `${name} is see-through, so it needs a background`).toBeDefined();
  const [br, bg, bb] = colour(tokens, below, ...rest);
  return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a), 1];
}

function luminance([r, g, b]: Rgba): number {
  const [lr, lg, lb] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** Contrast of text on a background; both may be see-through over the layers after them. */
function contrast(tokens: Tokens, text: string, background: string, ...under: string[]): number {
  const back = colour(tokens, background, ...under);
  const front = colour(tokens, text, background, ...under);
  const [hi, lo] = [luminance(front), luminance(back)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

type Pair = [text: string, background: string, ...under: string[]];

function expectContrast(mode: keyof typeof MODES, pairs: Pair[], minimum: number) {
  for (const [text, ...background] of pairs) {
    const ratio = contrast(MODES[mode], text, ...(background as [string, ...string[]]));
    expect(ratio, `${mode}: ${text} on ${background.join(" over ")}`).toBeGreaterThanOrEqual(
      minimum,
    );
  }
}

const SMALL_TEXT_INKS = [
  "--green-ink",
  "--marigold-ink",
  "--coral-ink",
  "--cerulean-ink",
  "--raspberry-ink",
];
const ICON_PAIRS: Pair[] = [
  ["--green-ink", "--icon-stage-change"],
  ["--cerulean-ink", "--icon-call"],
  ["--marigold-ink", "--icon-email"],
  ["--coral-ink", "--icon-note"],
];
// Fills and the text on them are the same in both modes (C12).
const FILL_PAIRS: Pair[] = ["--green", "--marigold", "--coral", "--mist"].map((fill) => [
  "--on-fill",
  fill,
]);
const BOLD_FILL_PAIRS: Pair[] = [
  ["--on-bold-fill", "--cerulean"],
  ["--on-bold-fill", "--raspberry"],
];

describe("dark mode text contrast (C12)", () => {
  const surfaces = [
    "--page",
    "--panel",
    "--column",
    "--column-closed",
    "--sunken",
    "--hover",
    "--card-lifted",
  ];

  it("body and muted text pass on every surface", () => {
    expectContrast(
      "dark",
      surfaces.flatMap((surface): Pair[] => [
        ["--text", surface],
        ["--muted", surface],
      ]),
      NORMAL_TEXT,
    );
  });

  it("links and the small text brand colours pass on the page, panels and columns", () => {
    const pairs = ["--link", ...SMALL_TEXT_INKS].flatMap((ink) =>
      ["--page", "--panel", "--column", "--column-closed"].map((surface): Pair => [ink, surface]),
    );
    expectContrast("dark", pairs, NORMAL_TEXT);
  });

  it("text on tints, tooltips, chips and chart axes passes", () => {
    expectContrast(
      "dark",
      [
        ...ICON_PAIRS,
        ["--raspberry-ink", "--invalid-tint"],
        ["--raspberry-ink", "--notice-tint"],
        ["--tip-text", "--tip"],
        ["--tip-muted", "--tip"],
        ["--on-selected", "--selected"],
        ["--on-selected-muted", "--selected"],
        ["--muted", "--column-button", "--column"],
        ["--raspberry-ink", "--card-lifted"],
        ["--chart-axis", "--panel"],
      ],
      NORMAL_TEXT,
    );
  });
});

describe("brand colour contrast in both modes (C2)", () => {
  it("the darker small text versions pass on white panels in light mode", () => {
    expectContrast(
      "light",
      SMALL_TEXT_INKS.map((ink): Pair => [ink, "--panel"]),
      NORMAL_TEXT,
    );
  });

  it("body text passes on the light page, panels and columns", () => {
    expectContrast(
      "light",
      ["--page", "--panel", "--column", "--column-closed"].map((s): Pair => ["--text", s]),
      NORMAL_TEXT,
    );
  });

  it("Raspberry text passes on its tints, and tooltip and chip text on theirs", () => {
    expectContrast(
      "light",
      [
        ["--raspberry-ink", "--invalid-tint"],
        ["--raspberry-ink", "--notice-tint"],
        ["--tip-text", "--tip"],
        ["--on-selected", "--selected"],
      ],
      NORMAL_TEXT,
    );
  });

  it.each(["light", "dark"] as const)("Midnight passes on the brand fills in %s mode", (mode) => {
    expectContrast(mode, FILL_PAIRS, NORMAL_TEXT);
  });

  it.each(["light", "dark"] as const)(
    "white bold text passes on Cerulean and Raspberry in %s mode",
    (mode) => {
      expectContrast(mode, BOLD_FILL_PAIRS, BOLD_TEXT);
    },
  );
});

describe("the dark mode switch (UI-17)", () => {
  it("shows off and on clearly on the sidebar, which is the same in both modes", () => {
    expectContrast(
      "light",
      [
        ["--side-text", "--side-switch", "--side"], // off: the knob on its track
        ["--green", "--side"], // on: the Sea Green track on the sidebar
        ["--on-fill", "--green"], // on: the knob on its track
      ],
      NON_TEXT,
    );
  });
});

describe("tokens.css", () => {
  it("keeps light mode's colours as they were before dark mode (VD-4)", () => {
    const resolved = Object.fromEntries(
      Object.keys(lightBlock).map((name) => [name, resolve(lightBlock, lightBlock[name])]),
    );
    expect(resolved).toMatchObject({
      "--green": "#06d6a0",
      "--marigold": "#ffc145",
      "--coral": "#f78c6b",
      "--cerulean": "#118ab2",
      "--raspberry": "#ef476f",
      "--mist": "#cdd8db",
      "--on-fill": "#073b4c",
      "--on-bold-fill": "#ffffff",
      "--side": "#073b4c",
      "--side-text": "#cdd8db",
      "--side-title": "#ffffff",
      "--side-muted": "rgba(205, 216, 219, 0.6)",
      "--side-hover": "rgba(205, 216, 219, 0.1)",
      "--side-switch": "rgba(205, 216, 219, 0.3)",
      "--text": "#073b4c",
      "--muted": "rgba(7, 59, 76, 0.65)",
      "--page": "#f0f4f5",
      "--panel": "#ffffff",
      "--sunken": "#f0f4f5",
      "--hover": "#f7fafa",
      "--line": "#edf1f2",
      "--column": "#e5ecee",
      "--column-closed": "#eaf0f1",
      "--column-button": "rgba(255, 255, 255, 0.55)",
      "--selected": "#073b4c",
      "--on-selected": "#ffffff",
      "--on-selected-muted": "#cdd8db",
      "--tip": "#073b4c",
      "--tip-text": "#ffffff",
      "--tip-muted": "#cdd8db",
      "--backdrop": "rgba(7, 59, 76, 0.32)",
      "--green-ink": "#057a5c",
      "--marigold-ink": "#8a5a00",
      "--coral-ink": "#b4492a",
      "--cerulean-ink": "#0e7a9e",
      "--raspberry-ink": "#c8284f",
      "--link": "#0e7a9e",
      "--focus": "#0e7a9e",
      "--invalid-tint": "#fdf0f3",
      "--notice-tint": "#fdeaef",
      "--icon-stage-change": "#e6f7f1",
      "--icon-call": "#e3f1f6",
      "--icon-email": "#fff4dc",
      "--icon-note": "#fdeae3",
      "--drop-tint": "rgba(6, 214, 160, 0.12)",
      "--drop-space": "rgba(6, 214, 160, 0.18)",
      "--card-lifted": "#ffffff",
      "--chart-axis": "rgba(7, 59, 76, 0.6)",
      "--chart-cursor": "rgba(7, 59, 76, 0.2)",
      "--chart-cursor-fill": "rgba(7, 59, 76, 0.05)",
      "--legend-expected": "#9aa9ae",
      "--legend-value": "#d7e0e3",
      "--track": "#f0f4f5",
      "--soft": "0 1px 2px rgba(7, 59, 76, 0.04), 0 4px 16px rgba(7, 59, 76, 0.05)",
      "--lift": "0 12px 28px rgba(7, 59, 76, 0.22)",
      "--card-shadow": "0 1px 2px rgba(7, 59, 76, 0.06)",
      "--card-hover-shadow": "0 2px 8px rgba(7, 59, 76, 0.1)",
      "--drawer-shadow": "-12px 0 32px rgba(7, 59, 76, 0.16)",
    });
  });

  it("gives dark values only to tokens light mode has, and leaves the brand fills alone", () => {
    for (const name of Object.keys(darkBlock)) expect(lightBlock, name).toHaveProperty(name);
    for (const fixed of ["--green", "--marigold", "--coral", "--cerulean", "--raspberry", "--mist"])
      expect(darkBlock).not.toHaveProperty(fixed);
    for (const fixed of ["--on-fill", "--on-bold-fill", "--side", "--side-text", "--side-switch"])
      expect(darkBlock).not.toHaveProperty(fixed);
  });

  it("defines every token the app uses", () => {
    const src = path.resolve(here, "../..");
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.(css|ts|tsx)$/.test(file) && !/\.test\.tsx?$/.test(file),
    );
    const used = new Set(
      files.flatMap((file) =>
        [...readFileSync(path.join(src, file), "utf8").matchAll(/var\((--[\w-]+)\)/g)].map(
          ([, name]) => name,
        ),
      ),
    );
    const missing = [...used].filter((name) => !(name in lightBlock));
    expect(missing).toEqual([]);
  });
});
