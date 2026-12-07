import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import JournalNavigation from "./JournalNavigation.jsx";

it("exposes all four destinations and marks the current view", () => {
  const onNavigate = vi.fn();
  const { rerender } = render(<JournalNavigation view="today" onNavigate={onNavigate} />);
  const navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
  expect(navigation.getAllByRole("button").map((button) => button.textContent)).toEqual([
    "Today", "Rhythm", "Journal", "History",
  ]);
  expect(navigation.getByRole("button", { name: "Today" })).toHaveAttribute("aria-current", "page");

  fireEvent.click(navigation.getByRole("button", { name: "History" }));
  expect(onNavigate).toHaveBeenCalledWith("history");
  rerender(<JournalNavigation view="history" onNavigate={onNavigate} />);
  expect(navigation.getByRole("button", { name: "History" })).toHaveAttribute("aria-current", "page");
});
