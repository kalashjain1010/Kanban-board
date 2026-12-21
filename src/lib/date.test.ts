import { describe, expect, it } from "vitest";
import { addDays, dueStatus, formatDue, isISODate } from "./date";

describe("date helpers", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("validates real calendar dates only", () => {
    expect(isISODate("2026-12-21")).toBe(true);
    expect(isISODate("2026-02-30")).toBe(false);
    expect(isISODate("21/12/2026")).toBe(false);
    expect(isISODate(20261221)).toBe(false);
  });

  it("classifies due dates relative to today", () => {
    const today = "2026-12-21";
    expect(dueStatus("2026-12-20", today)).toBe("overdue");
    expect(dueStatus("2026-12-21", today)).toBe("today");
    expect(dueStatus("2026-12-23", today)).toBe("soon");
    expect(dueStatus("2026-12-30", today)).toBe("later");
  });

  it("uses relative labels near today", () => {
    const today = "2026-12-21";
    expect(formatDue("2026-12-21", today)).toBe("Today");
    expect(formatDue("2026-12-22", today)).toBe("Tomorrow");
    expect(formatDue("2026-12-20", today)).toBe("Yesterday");
  });
});
