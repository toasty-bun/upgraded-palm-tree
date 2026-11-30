import { describe, it, expect } from "vitest";
import { formatEntryTime, groupEntriesByDate, exportJournalText } from "./journal.js";
import { addDays } from "./emotion.js";

describe("formatEntryTime", () => {
  it("formats morning and afternoon times with zero-padded minutes", () => {
    const d = new Date(2026, 0, 5, 9, 4);
    expect(formatEntryTime(d.toISOString())).toBe("9:04AM");
  });

  it("formats noon and midnight correctly", () => {
    expect(formatEntryTime(new Date(2026, 0, 5, 12, 0).toISOString())).toBe("12:00PM");
    expect(formatEntryTime(new Date(2026, 0, 5, 0, 0).toISOString())).toBe("12:00AM");
  });
});

describe("groupEntriesByDate", () => {
  it("groups and sorts each day's entries oldest-first", () => {
    const entries = [
      { local_date: "2026-01-05", created_at: "2026-01-05T15:00:00.000Z", body: "later" },
      { local_date: "2026-01-05", created_at: "2026-01-05T09:00:00.000Z", body: "earlier" },
      { local_date: "2026-01-06", created_at: "2026-01-06T09:00:00.000Z", body: "next day" },
    ];
    const map = groupEntriesByDate(entries);
    expect(map.get("2026-01-05").map((e) => e.body)).toEqual(["earlier", "later"]);
    expect(map.get("2026-01-06")).toHaveLength(1);
  });
});

describe("exportJournalText", () => {
  it("says so when there's nothing written yet", () => {
    expect(exportJournalText([])).toContain("Nothing written yet.");
  });

  it("groups entries under one header per date, in date then time order", () => {
    const entries = [
      { local_date: "2026-01-06", created_at: "2026-01-06T09:00:00.000Z", body: "second day" },
      { local_date: "2026-01-05", created_at: "2026-01-05T15:00:00.000Z", body: "later first day" },
      { local_date: "2026-01-05", created_at: "2026-01-05T09:00:00.000Z", body: "earlier first day" },
    ];
    const text = exportJournalText(entries);
    const dateOrder = ["2026-01-05", "2026-01-06"].map((d) => text.indexOf(d));
    expect(dateOrder[0]).toBeLessThan(dateOrder[1]);
    expect(text.indexOf("earlier first day")).toBeLessThan(text.indexOf("later first day"));
    expect(text).toContain("3 entries");
  });
});

describe("addDays", () => {
  it("steps forward and backward across month boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-02-01", -1)).toBe("2026-01-31");
  });

  it("steps forward across a year boundary", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
