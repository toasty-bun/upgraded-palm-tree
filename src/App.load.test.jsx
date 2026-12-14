import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

// The failed-load bug: a load that fails must never be treated as a new
// account, and nothing may be saved until a load has succeeded.

const storage = vi.hoisted(() => ({
  loadState: vi.fn(),
  saveState: vi.fn(),
  clearState: vi.fn(),
}));

vi.mock("./lib/storage.js", () => storage);
vi.mock("./lib/colorStorage.js", () => ({
  loadPaletteOverrides: vi.fn().mockResolvedValue([]),
  savePaletteEntry: vi.fn(),
  loadCheckins: vi.fn().mockResolvedValue([]),
  addCheckin: vi.fn(),
  deleteCheckinGroup: vi.fn(),
  clearAllColorData: vi.fn(),
}));
vi.mock("./lib/journalStorage.js", () => ({
  loadEntries: vi.fn().mockResolvedValue([]),
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
  deleteEntry: vi.fn(),
  clearAllEntries: vi.fn(),
}));
vi.mock("./lib/accountDeletion.js", () => ({ deleteAccount: vi.fn() }));
vi.mock("./lib/platform.js", () => ({ isNative: () => false }));
vi.mock("./lib/supabase.js", () => ({
  supabaseReady: true,
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: { user: { id: "user-1" } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signOut: vi.fn().mockResolvedValue({}),
    },
  },
}));
vi.mock("./components/Splash.jsx", () => ({ default: () => null }));
vi.mock("./components/UpdateBanner.jsx", () => ({ default: () => null }));
vi.mock("./components/InstallPrompt.jsx", () => ({ default: () => null }));

import App from "./App.jsx";

const SAVED = {
  tasks: [{ id: 7, name: "Water the garden", effort: "light", done: false }],
  weekLog: [[0, 3, "light"]],
  chronotype: "lark",
  onboarded: true,
  mode: "light",
};

// Longer than the 600 ms save debounce in App.jsx.
const pastSaveDebounce = () => act(() => new Promise((r) => setTimeout(r, 800)));

beforeEach(() => {
  storage.loadState.mockReset();
  storage.saveState.mockReset().mockResolvedValue();
  storage.clearState.mockReset().mockResolvedValue();
  window.scrollTo = vi.fn();
});

afterEach(() => vi.restoreAllMocks());

describe("App loading saved state", () => {
  it("shows a retry screen and saves nothing when the load fails", async () => {
    storage.loadState.mockRejectedValue(new Error("Failed to fetch"));
    render(<App />);

    expect(await screen.findByText("Couldn't load your rhythm.")).toBeInTheDocument();
    expect(screen.queryByText("Life has a rhythm. Find yours.")).not.toBeInTheDocument();

    await pastSaveDebounce();
    expect(storage.saveState).not.toHaveBeenCalled();
  });

  it("loads the real data on retry and only then saves it", async () => {
    storage.loadState
      .mockRejectedValueOnce(new Error("Failed to fetch"))
      .mockResolvedValueOnce(SAVED);
    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Water the garden")).toBeInTheDocument();
    expect(storage.loadState).toHaveBeenCalledTimes(2);

    await waitFor(() => expect(storage.saveState).toHaveBeenCalled(), { timeout: 2000 });
    for (const [saved] of storage.saveState.mock.calls) {
      expect(saved.tasks).toEqual(SAVED.tasks);
      expect(saved.weekLog).toEqual(SAVED.weekLog);
      expect(saved.onboarded).toBe(true);
    }
  });

  it("still starts onboarding for a new account with no saved state", async () => {
    storage.loadState.mockResolvedValue(null);
    render(<App />);

    expect(await screen.findByText("Life has a rhythm. Find yours.")).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load your rhythm.")).not.toBeInTheDocument();
  });
});
