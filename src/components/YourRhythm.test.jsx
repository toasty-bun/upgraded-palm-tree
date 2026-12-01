import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import YourRhythm from "./YourRhythm.jsx";
import { THEMES } from "../lib/theme.js";

const t = THEMES.light;

function setup(onReset) {
  render(
    <YourRhythm
      theme={t}
      weekLog={[]}
      checkins={[]}
      calendarMonth={new Date(2026, 0, 1)}
      onPrevMonth={vi.fn()}
      onNextMonth={vi.fn()}
      onDeleteCheckinGroup={vi.fn()}
      onReset={onReset}
    />
  );
}

describe("YourRhythm demo-data reset", () => {
  it("hides 'Reset demo data' when onReset is not provided (real, signed-in account)", () => {
    setup(null);
    expect(screen.queryByText("Reset demo data")).not.toBeInTheDocument();
  });

  it("shows 'Reset demo data' when onReset is provided (local/offline demo mode)", () => {
    setup(vi.fn());
    expect(screen.getByText("Reset demo data")).toBeInTheDocument();
  });
});
