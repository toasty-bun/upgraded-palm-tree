import { describe, it, expect } from "vitest";
import {
  HOURS, DAYS, NEIGHBOR_FALLOFF,
  fmtHour, applyEvidence, findWindows, summarizeWeek, describeCurve,
} from "./model.js";

describe("fmtHour", () => {
  it("formats morning hours", () => {
    expect(fmtHour(5)).toBe("5AM");
    expect(fmtHour(11)).toBe("11AM");
  });

  it("formats noon as 12PM", () => {
    expect(fmtHour(12)).toBe("12PM");
  });

  it("formats afternoon/evening hours", () => {
    expect(fmtHour(15)).toBe("3PM");
    expect(fmtHour(23)).toBe("11PM");
  });

  it("formats midnight as 12AM", () => {
    expect(fmtHour(0)).toBe("12AM");
  });
});

describe("applyEvidence", () => {
  const flat = HOURS.map(() => 0.5);

  it("nudges the target hour toward the evidence value", () => {
    const { next } = applyEvidence(flat, 5, 0.9, 0.2);
    // v*(1-rate) + evidence*rate = 0.5*0.8 + 0.9*0.2 = 0.58
    expect(next[5]).toBeCloseTo(0.58, 5);
  });

  it("only touches the target and its near neighbors", () => {
    const { touched } = applyEvidence(flat, 5, 0.9, 0.2);
    const expectedTouched = flat
      .map((_, i) => i)
      .filter((i) => Math.abs(i - 5) < NEIGHBOR_FALLOFF.length);
    expect(touched.sort()).toEqual(expectedTouched.sort());
  });

  it("applies falloff so farther neighbors move less", () => {
    const { next } = applyEvidence(flat, 5, 0.9, 0.2);
    const moveAt = (i) => Math.abs(next[i] - 0.5);
    expect(moveAt(5)).toBeGreaterThan(moveAt(6));
    expect(moveAt(6)).toBeGreaterThan(moveAt(7));
  });

  it("leaves hours outside the falloff window unchanged", () => {
    const { next } = applyEvidence(flat, 5, 0.9, 0.2);
    expect(next[5 + NEIGHBOR_FALLOFF.length]).toBe(0.5);
  });

  it("clamps results to [0.05, 1]", () => {
    const { next: raised } = applyEvidence(flat, 0, 1, 1);
    expect(raised[0]).toBeLessThanOrEqual(1);
    const { next: lowered } = applyEvidence(flat, 0, 0, 1);
    expect(lowered[0]).toBeGreaterThanOrEqual(0.05);
  });
});

describe("findWindows", () => {
  it("returns no windows when minEnergy is null", () => {
    expect(findWindows([0.1, 0.9, 0.1], null)).toEqual([]);
  });

  it("finds a single contiguous window above threshold", () => {
    const curve = [0.1, 0.5, 0.8, 0.5, 0.1];
    expect(findWindows(curve, 0.5)).toEqual([[1, 3]]);
  });

  it("treats a curve entirely above threshold as one window spanning it all", () => {
    const curve = [0.6, 0.7, 0.8];
    expect(findWindows(curve, 0.5)).toEqual([[0, 2]]);
  });

  it("finds multiple disjoint windows", () => {
    const curve = [0.8, 0.1, 0.8, 0.1, 0.8];
    expect(findWindows(curve, 0.5)).toEqual([[0, 0], [2, 2], [4, 4]]);
  });

  it("returns no windows when nothing meets the threshold", () => {
    expect(findWindows([0.1, 0.2, 0.1], 0.9)).toEqual([]);
  });
});

describe("summarizeWeek", () => {
  it("aggregates counts, totals, and the deep-work center", () => {
    const weekLog = [
      [0, 10, "deep"], [0, 12, "deep"],
      [1, 9, "steady"],
      [2, 14, "light"],
    ];
    const stats = summarizeWeek(weekLog);

    expect(stats.perDay[0]).toEqual({ deep: 2, steady: 0, light: 0 });
    expect(stats.perDay[1]).toEqual({ deep: 0, steady: 1, light: 0 });
    expect(stats.totalDeep).toBe(2);
    expect(stats.counts).toEqual([2, 1, 1, 0, 0, 0, 0]);
    expect(stats.bestDay).toBe(DAYS[0]);
    // avg of hour-indices 10 and 12 -> index 11 -> HOURS[11]
    expect(stats.avgDeepHour).toBe(HOURS[11]);
  });

  it("signals no data instead of defaulting best/quiet day to Monday", () => {
    const stats = summarizeWeek([]);
    expect(stats.avgDeepHour).toBeNull();
    expect(stats.totalDeep).toBe(0);
    expect(stats.counts.every((c) => c === 0)).toBe(true);
    expect(stats.hasData).toBe(false);
    expect(stats.bestDay).toBeNull();
    expect(stats.quietDay).toBeNull();
  });

  it("reports hasData true once there's any completion", () => {
    const stats = summarizeWeek([[2, 9, "light"]]);
    expect(stats.hasData).toBe(true);
    expect(stats.bestDay).toBe(DAYS[2]);
    expect(stats.quietDay).toBe(DAYS[0]);
  });
});

describe("describeCurve", () => {
  it("names the peak and dip hours", () => {
    const curve = HOURS.map(() => 0.5);
    curve[2] = 0.95; // HOURS[2] = 7
    curve[10] = 0.1; // HOURS[10] = 15
    expect(describeCurve(curve)).toBe("Highest near 7AM, lowest near 3PM.");
  });

  it("describes a flat curve without naming a single hour", () => {
    const curve = HOURS.map(() => 0.6);
    expect(describeCurve(curve)).toBe("Fairly even through the day so far.");
  });
});
