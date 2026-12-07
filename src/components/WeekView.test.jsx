import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import WeekView from "./WeekView.jsx";
import { THEMES } from "../lib/theme.js";

describe("WeekView empty state", () => {
  it("shows the intentional empty state when there's no activity yet", () => {
    render(<WeekView theme={THEMES.light} weekLog={[]} />);
    expect(screen.getByText("Your rhythm starts here.")).toBeInTheDocument();
    expect(screen.getByText(/patterns will begin to take shape here/)).toBeInTheDocument();
    // The real weekly chart/cards should not render in this state.
    expect(screen.queryByText("Deep sessions")).not.toBeInTheDocument();
  });

  it("shows the real chart and stat cards once there's activity", () => {
    render(<WeekView theme={THEMES.light} weekLog={[[0, 10, "deep"]]} />);
    expect(screen.queryByText("Your rhythm starts here.")).not.toBeInTheDocument();
    expect(screen.getByText("Deep sessions")).toBeInTheDocument();
    expect(screen.getByText("Mon: 1 deep, 0 steady, 0 light.")).toBeInTheDocument();
  });
});
