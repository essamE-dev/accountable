import { describe, expect, it } from "vitest";
import { poundsToPence, formatMoney, formatMoneyShort } from "./money";

describe("formatMoney", () => {
  it("shows whole pounds with a thousands separator", () => {
    expect(formatMoney(12500)).toBe("£12,500");
    expect(formatMoney(1250000)).toBe("£1,250,000");
  });
  it("shows zero as £0", () => {
    expect(formatMoney(0)).toBe("£0");
  });
  it("shows pence only when there are some, rounded to the penny", () => {
    expect(formatMoney(12500.5)).toBe("£12,500.50");
    expect(formatMoney(0.1 + 0.2)).toBe("£0.30");
    expect(formatMoney(99.999)).toBe("£100");
  });
});

describe("formatMoneyShort", () => {
  it("uses k for thousands and m for millions", () => {
    expect(formatMoneyShort(12500)).toBe("£12.5k");
    expect(formatMoneyShort(12000)).toBe("£12k");
    expect(formatMoneyShort(1200000)).toBe("£1.2m");
    expect(formatMoneyShort(999999)).toBe("£1m");
  });
  it("keeps small amounts and zero whole", () => {
    expect(formatMoneyShort(950)).toBe("£950");
    expect(formatMoneyShort(0)).toBe("£0");
  });
});

describe("poundsToPence", () => {
  it("rounds to the nearest cent", () => {
    expect(poundsToPence(0.1 + 0.2)).toBe(30);
    expect(poundsToPence(12500.555)).toBe(1250056);
    expect(poundsToPence(19.99)).toBe(1999);
  });
});
