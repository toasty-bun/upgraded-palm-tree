import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import JournalReflection from "./JournalReflection.jsx";

it("saves a reflection only on request and keeps the draft when saving fails", async () => {
  const onSave = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({});
  render(<JournalReflection onSave={onSave} />);

  const draft = screen.getByRole("textbox");
  const save = screen.getByRole("button", { name: "Save reflection" });
  expect(save).toBeDisabled();
  fireEvent.change(draft, { target: { value: "The morning was quiet." } });
  expect(onSave).not.toHaveBeenCalled();

  fireEvent.click(save);
  expect(await screen.findByText("Couldn't save the reflection. Try again.")).toBeInTheDocument();
  expect(draft).toHaveValue("The morning was quiet.");

  fireEvent.click(save);
  expect(await screen.findByText("Reflection saved to Journal.")).toBeInTheDocument();
  expect(onSave).toHaveBeenLastCalledWith("The morning was quiet.");
  expect(draft).toHaveValue("");
});
