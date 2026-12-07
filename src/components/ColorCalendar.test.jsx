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
