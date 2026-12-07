import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { THEMES } from "../lib/theme.js";
import ColorCalendar from "./ColorCalendar.jsx";

it("renders historical custom pigments in the calendar and retains their labels and removal action", () => {
  const onDeleteGroup = vi.fn();
  const day = new Date(2026, 11, 7, 12);
  const checkins = [
    { id: "first", checkin_group_id: "group", label_snapshot: "Ocean", hex_snapshot: "#12657a" },
    { id: "second", checkin_group_id: "group", label_snapshot: "Sand", hex_snapshot: "#f6d298" },
  ].map((row) => ({ ...row, local_date: "2026-12-07" }));

  render(
    <ColorCalendar
      theme={THEMES.dark}
      checkins={checkins}
      month={day}
      onPrevMonth={vi.fn()}
      onNextMonth={vi.fn()}
      onDeleteGroup={onDeleteGroup}
    />
  );

  const dayButton = screen.getByRole("button", { name: "Mon Dec 07 2026, 1 check-in" });
  const pigments = Array.from(dayButton.querySelectorAll(".watercolor-dot"), (dot) =>
    dot.style.getPropertyValue("--pigment")
  );
  expect(pigments).toEqual(["#12657a", "#f6d298"]);

  fireEvent.click(dayButton);
  expect(dayButton).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Remove this check-in (Ocean + Sand)" }));
  expect(onDeleteGroup).toHaveBeenCalledWith("group");
});

it("limits a busy day's preview while keeping every recorded color in its details", () => {
  const colors = ["#12657a", "#f6d298", "#7f8863", "#795570"];
  const checkins = [...colors, colors[0]].map((hex, index) => ({
    id: String(index), checkin_group_id: "group", local_date: "2026-12-07",
    label_snapshot: `Color ${index + 1}`, hex_snapshot: hex,
  }));
  const { container } = render(
    <ColorCalendar theme={THEMES.dark} checkins={checkins} month={new Date(2026, 11, 7)}
      onPrevMonth={vi.fn()} onNextMonth={vi.fn()} onDeleteGroup={vi.fn()} />
  );
  const day = screen.getByRole("button", { name: "Mon Dec 07 2026, 1 check-in" });
  expect(day.querySelectorAll(".watercolor-dot")).toHaveLength(3);
  fireEvent.click(day);
  expect(container.querySelectorAll(".calendar-record .watercolor-dot")).toHaveLength(5);
  expect(screen.getByText("Color 1 + Color 2 + Color 3 + Color 4 + Color 5")).toBeInTheDocument();
});
