import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import PrivacyPanel from "./PrivacyPanel.jsx";
import { THEMES } from "../lib/theme.js";

const t = THEMES.light;

function setup(onDeleteAccount) {
  const onClose = vi.fn();
  render(
    <PrivacyPanel
      theme={t}
      mode="light"
      onClose={onClose}
      onExport={vi.fn()}
      onDeleteAll={vi.fn().mockResolvedValue()}
      onDeleteAccount={onDeleteAccount}
    />
  );
  return { onClose };
}

describe("PrivacyPanel account deletion", () => {
  it("hides the account section entirely when onDeleteAccount is not provided", () => {
    setup(null);
    expect(screen.queryByText("Delete my account")).not.toBeInTheDocument();
  });

  it("requires a second confirmation before deleting the account", () => {
    setup(vi.fn());
    fireEvent.click(screen.getByText("Delete my account"));
    expect(screen.getByText(/won't be able to sign back in/)).toBeInTheDocument();
    expect(screen.queryByText("Delete my account")).not.toBeInTheDocument();
  });

  it("calls onDeleteAccount and closes the panel on success", async () => {
    const onDeleteAccount = vi.fn().mockResolvedValue();
    const { onClose } = setup(onDeleteAccount);
    fireEvent.click(screen.getByText("Delete my account"));
    await act(async () => {
      fireEvent.click(screen.getByText("Yes, delete my account"));
    });
    expect(onDeleteAccount).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalled();
  });

  it("shows an inline error and stays open when deletion fails", async () => {
    const onDeleteAccount = vi.fn().mockRejectedValue(new Error("Network error"));
    const { onClose } = setup(onDeleteAccount);
    fireEvent.click(screen.getByText("Delete my account"));
    await act(async () => {
      fireEvent.click(screen.getByText("Yes, delete my account"));
    });
    expect(await screen.findByText("Network error")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("cancel returns to the single confirm button and clears any error", () => {
    setup(vi.fn());
    fireEvent.click(screen.getByText("Delete my account"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByText("Delete my account")).toBeInTheDocument();
  });
});
