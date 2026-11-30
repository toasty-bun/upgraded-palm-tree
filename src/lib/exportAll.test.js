import { describe, it, expect } from "vitest";
import { exportAllDataText } from "./exportAll.js";
import { HOURS } from "./model.js";

const base = {
  curve: HOURS.map(() => 0.5),
  chronotype: "between",
  tasks: [{ id: 1, name: "Write report", effort: "deep", done: false }],
  weekLog: [[0, 3, "deep"]],
  checkins: [
    { id: "a", local_date: "2026-01-05", checkin_group_id: "g1", color_key: "sage", hex_snapshot: "#9EB398", label_snapshot: "Grounded" },
    { id: "b", local_date: "2026-01-05", checkin_group_id: "g1", color_key: "dustyRose", hex_snapshot: "#BD929E", label_snapshot: "Tender" },
  ],
  journalEntries: [
    { id: "j1", local_date: "2026-01-05", body: "A good day.", created_at: "2026-01-05T09:00:00.000Z" },
  ],
};

describe("exportAllDataText", () => {
  it("includes all three sections with their data", () => {
    const text = exportAllDataText(base);
    expect(text).toContain("== Energy & tasks ==");
    expect(text).toContain("Chronotype: between");
    expect(text).toContain("Write report");
    expect(text).toContain("== Color check-ins ==");
    expect(text).toContain("2026-01-05: Grounded + Tender");
    expect(text).toContain("== Journal ==");
    expect(text).toContain("A good day.");
  });

  it("says so when tasks or check-ins are empty, without throwing", () => {
    const text = exportAllDataText({ ...base, tasks: [], checkins: [], journalEntries: [] });
    expect(text).toContain("(none)");
    expect(text).toContain("Nothing written yet.");
  });
});
