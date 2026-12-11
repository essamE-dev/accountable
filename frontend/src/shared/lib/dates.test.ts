import { afterEach, describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatDayMonth, toDateTimeInput, toDateInput } from "./dates";

const originalTz = process.env.TZ;
afterEach(() => {
  process.env.TZ = originalTz;
});

describe("dates", () => {
  it("formats a plain date as 9 Dec 2026", () => {
    expect(formatDate("2026-12-09")).toBe("9 Dec 2026");
  });
  it("formats a date and time as 9 Dec 2026, 14:30", () => {
    expect(formatDateTime("2026-12-09T14:30:00")).toBe("9 Dec 2026, 14:30");
  });
  it("formats day and month for short lists", () => {
    expect(formatDayMonth("2026-12-02")).toBe("2 Dec");
  });
  it("does not shift plain dates a day across time zones", () => {
    for (const tz of ["America/Los_Angeles", "Pacific/Auckland", "UTC"]) {
      process.env.TZ = tz;
      expect(formatDate("2027-01-01")).toBe("1 Jan 2027");
      expect(formatDateTime("2027-01-01T00:30:00")).toBe("1 Jan 2027, 00:30");
    }
  });
  it("gives local values for date and date-time inputs", () => {
    const moment = new Date(2026, 11, 9, 14, 30, 45);
    expect(toDateInput(moment)).toBe("2026-12-09");
    expect(toDateTimeInput(moment)).toBe("2026-12-09T14:30");
  });
});
