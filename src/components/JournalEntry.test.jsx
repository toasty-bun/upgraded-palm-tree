import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import JournalEntry from "./JournalEntry.jsx";
import { THEMES } from "../lib/theme.js";

const t = THEMES.light;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("JournalEntry delete visibility", () => {
  it("hides Delete for a draft with no saved entry yet", () => {
    render(<JournalEntry theme={t} entry={null} onCreate={vi.fn()} onUpdate={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.queryByLabelText("Delete this entry")).not.toBeInTheDocument();
  });

  it("shows Delete once the entry has been saved", () => {
    const entry = { id: "e1", body: "hello", created_at: new Date().toISOString() };
    render(<JournalEntry theme={t} entry={entry} onCreate={vi.fn()} onUpdate={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByLabelText("Delete this entry")).toBeInTheDocument();
  });
});

describe("JournalEntry save status and retry", () => {
  it("shows a retry control on failure, which re-attempts and succeeds", async () => {
    const entry = { id: "e1", body: "hello", created_at: new Date().toISOString() };
    const onUpdate = vi.fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(undefined);

    render(<JournalEntry theme={t} entry={entry} onCreate={vi.fn()} onUpdate={onUpdate} onDelete={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Journal entry"), { target: { value: "hello there" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });

    const retryButton = screen.getByText("Unable to save — retry");
    expect(onUpdate).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.click(retryButton);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });
});
