import { describe, expect, it } from "vitest";
import { fileSize, fromLocalInput, initials, relativeTime, sessionPhase, toLocalInput } from "./format";

describe("format helpers", () => {
  it("round-trips datetime-local values through UTC ISO", () => {
    const local = "2030-03-15T18:30";
    const iso = fromLocalInput(local);
    expect(iso).toMatch(/Z$/);
    expect(toLocalInput(iso)).toBe(local);
    expect(fromLocalInput("not a date")).toBe("");
  });

  it("derives session phases from the clock", () => {
    const now = Date.parse("2030-01-01T12:00:00Z");
    const s = (startOffsetMin, dur = 60, status = "scheduled") => ({
      status,
      starts_at: new Date(now + startOffsetMin * 60000).toISOString(),
      ends_at: new Date(now + (startOffsetMin + dur) * 60000).toISOString(),
    });
    expect(sessionPhase(s(120), now)).toBe("upcoming");
    expect(sessionPhase(s(10), now)).toBe("soon");
    expect(sessionPhase(s(-10), now)).toBe("live");
    expect(sessionPhase(s(-90), now)).toBe("wrapup");
    expect(sessionPhase(s(-600), now)).toBe("past");
    expect(sessionPhase(s(60, 60, "cancelled"), now)).toBe("cancelled");
  });

  it("formats sizes, initials and relative times", () => {
    expect(fileSize(512)).toBe("512 B");
    expect(fileSize(2048)).toBe("2 KB");
    expect(fileSize(3 * 1024 * 1024)).toBe("3.0 MB");
    expect(initials("ada lovelace")).toBe("AL");
    expect(initials("")).toBe("?");
    expect(relativeTime(new Date())).toBe("just now");
    expect(relativeTime(new Date(Date.now() - 2 * 3600000))).toMatch(/2 hours ago/);
  });
});
