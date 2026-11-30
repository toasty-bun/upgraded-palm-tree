import { describe, it, expect } from "vitest";
import {
  DEFAULT_PALETTE, localDateKey, effectivePalette,
  groupCheckinsByDate, groupByCheckinGroup, monthGrid,
} from "./emotion.js";

describe("localDateKey", () => {
  it("formats using local date parts, zero-padded", () => {
    expect(localDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(localDateKey(new Date(2026, 10, 23))).toBe("2026-11-23");
  });
});

describe("effectivePalette", () => {
  it("returns the defaults unchanged with no overrides", () => {
    expect(effectivePalette([])).toEqual(DEFAULT_PALETTE.map((c) => ({ ...c, archived: false })));
  });

  it("overrides a default's label/hex without changing its position", () => {
    const result = effectivePalette([{ color_key: "gold", label: "Renamed", hex: "#ABCDEF" }]);
    const gold = result.find((c) => c.key === "gold");
    expect(gold.label).toBe("Renamed");
    expect(gold.hex).toBe("#ABCDEF");
    expect(result.map((c) => c.key)).toEqual(DEFAULT_PALETTE.map((c) => c.key));
  });

  it("drops an archived default", () => {
    const result = effectivePalette([{ color_key: "sage", archived: true }]);
    expect(result.find((c) => c.key === "sage")).toBeUndefined();
    expect(result).toHaveLength(DEFAULT_PALETTE.length - 1);
  });

  it("appends custom colors after the defaults, in add order", () => {
    const result = effectivePalette([
      { color_key: "custom-1", label: "Electric", hex: "#FF00FF" },
      { color_key: "custom-2", label: "Stormy", hex: "#333344" },
    ]);
    expect(result.slice(-2).map((c) => c.key)).toEqual(["custom-1", "custom-2"]);
    expect(result).toHaveLength(DEFAULT_PALETTE.length + 2);
  });

  it("drops an archived custom color", () => {
    const result = effectivePalette([
      { color_key: "custom-1", label: "Electric", hex: "#FF00FF", archived: true },
    ]);
    expect(result.find((c) => c.key === "custom-1")).toBeUndefined();
  });
});

describe("groupCheckinsByDate", () => {
  it("groups rows by local_date", () => {
    const rows = [
      { local_date: "2026-01-05", color_key: "sage" },
      { local_date: "2026-01-05", color_key: "gold" },
      { local_date: "2026-01-06", color_key: "gray" },
    ];
    const map = groupCheckinsByDate(rows);
    expect(map.get("2026-01-05")).toHaveLength(2);
    expect(map.get("2026-01-06")).toHaveLength(1);
    expect(map.has("2026-01-07")).toBe(false);
  });
});

describe("groupByCheckinGroup", () => {
  it("groups rows sharing a checkin_group_id", () => {
    const rows = [
      { checkin_group_id: "g1", color_key: "sage" },
      { checkin_group_id: "g1", color_key: "gold" },
      { checkin_group_id: "g2", color_key: "gray" },
    ];
    const map = groupByCheckinGroup(rows);
    expect(map.get("g1")).toHaveLength(2);
    expect(map.get("g2")).toHaveLength(1);
  });
});

describe("monthGrid", () => {
  it("pads to full weeks and places day 1 at the right offset", () => {
    // January 2026 starts on a Thursday -> Mon-start offset of 3.
    const cells = monthGrid(2026, 0);
    expect(cells.length % 7).toBe(0);
    expect(cells[0]).toBeNull();
    expect(cells[1]).toBeNull();
    expect(cells[2]).toBeNull();
    expect(cells[3].getDate()).toBe(1);
    expect(cells[3].getMonth()).toBe(0);
  });

  it("includes every day of the month exactly once", () => {
    const cells = monthGrid(2026, 1); // February 2026, 28 days
    const days = cells.filter(Boolean).map((d) => d.getDate());
    expect(days).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  });
});
