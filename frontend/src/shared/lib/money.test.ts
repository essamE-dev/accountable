import { describe, expect, it } from "vitest";
import { dollarsToCents, formatMoney, formatMoneyShort } from "./money";

describe("formatMoney", () => {
  it("shows whole dollars with a thousands separator", () => {
    expect(formatMoney(12500)).toBe("$12,500");
    expect(formatMoney(1250000)).toBe("$1,250,000");
  });
  it("shows zero as $0", () => {
    expect(formatMoney(0)).toBe("$0");
  });
  it("shows cents only when there are some, rounded to the cent", () => {
    expect(formatMoney(12500.5)).toBe("$12,500.50");
    expect(formatMoney(0.1 + 0.2)).toBe("$0.30");
    expect(formatMoney(99.999)).toBe("$100");
  });
});

describe("formatMoneyShort", () => {
  it("uses k for thousands and m for millions", () => {
    expect(formatMoneyShort(12500)).toBe("$12.5k");
    expect(formatMoneyShort(12000)).toBe("$12k");
    expect(formatMoneyShort(1200000)).toBe("$1.2m");
    expect(formatMoneyShort(999999)).toBe("$1m");
  });
  it("keeps small amounts and zero whole", () => {
    expect(formatMoneyShort(950)).toBe("$950");
    expect(formatMoneyShort(0)).toBe("$0");
  });
});

describe("dollarsToCents", () => {
  it("rounds to the nearest cent", () => {
    expect(dollarsToCents(0.1 + 0.2)).toBe(30);
    expect(dollarsToCents(12500.555)).toBe(1250056);
    expect(dollarsToCents(19.99)).toBe(1999);
  });
});
