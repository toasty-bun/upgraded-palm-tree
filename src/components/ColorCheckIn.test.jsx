import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import ColorCheckIn from "./ColorCheckIn.jsx";
import { THEMES } from "../lib/theme.js";
import { DEFAULT_PALETTE } from "../lib/emotion.js";

const t = THEMES.light;

function setup(onAdd = vi.fn().mockResolvedValue([]), palette = DEFAULT_PALETTE) {
  const onToggleCustomize = vi.fn();
  const { container } = render(
    <ColorCheckIn
      theme={t}
      mode="light"
      palette={palette}
      todaysGroups={[]}
      onAdd={onAdd}
      onDelete={vi.fn()}
      onSavePaletteEntry={vi.fn()}
      onToggleCustomize={onToggleCustomize}
    />
  );
  return { onAdd, onToggleCustomize, container };
}

describe("ColorCheckIn selection feedback", () => {
  it("marks a selected swatch as pressed and shows its name", () => {
    setup();
    const sage = screen.getByRole("button", { name: /^Grounded/ });
    fireEvent.click(sage);
    expect(sage).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Grounded")).toBeInTheDocument();
  });

  it("shows an unobtrusive confirmation once the save actually resolves", async () => {
    const { onAdd } = setup();
    fireEvent.click(screen.getByRole("button", { name: /^Grounded/ }));
    await act(async () => {
      fireEvent.click(screen.getByText("Save check-in"));
    });
    expect(onAdd).toHaveBeenCalled();
    expect(await screen.findByText("Saved ✓")).toBeInTheDocument();
  });

  it("reports a failed save instead of a false success", async () => {
    setup(vi.fn().mockRejectedValue(new Error("offline")));
    fireEvent.click(screen.getByRole("button", { name: /^Grounded/ }));
    await act(async () => {
      fireEvent.click(screen.getByText("Save check-in"));
    });
    expect(await screen.findByText("Couldn't save — try again")).toBeInTheDocument();
  });
});


it("puts the custom-color control before saved custom swatches", () => {
  const palette = [...DEFAULT_PALETTE, { key: "custom-ocean", label: "Ocean", hex: "#123456" }];
  const { container, onToggleCustomize } = setup(undefined, palette);
  const controls = within(container.querySelector(".emotion-grid")).getAllByRole("button");
  expect(controls[8]).toHaveAccessibleName("Choose your own color");
  expect(controls[9]).toHaveAccessibleName("Ocean");
  fireEvent.click(controls[8]);
  expect(onToggleCustomize).toHaveBeenCalledOnce();
});
