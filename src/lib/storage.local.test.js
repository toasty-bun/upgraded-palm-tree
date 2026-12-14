import { describe, it, expect, vi, beforeEach } from "vitest";

// Supabase not configured: storage falls back to localStorage.
vi.mock("./supabase.js", () => ({ supabaseReady: false, supabase: null }));

import { loadState, saveState, LoadStateError } from "./storage.js";

beforeEach(() => localStorage.clear());

describe("loadState (local fallback)", () => {
  it("returns null when nothing has been saved", async () => {
    await expect(loadState()).resolves.toBeNull();
  });

  it("returns what saveState wrote", async () => {
    await saveState({ tasks: [{ id: 2 }] });
    await expect(loadState()).resolves.toEqual({ tasks: [{ id: 2 }] });
  });

  it("rejects, instead of returning null, when saved data can't be read", async () => {
    localStorage.setItem("tideline-state-v1", "{not json");
    await expect(loadState()).rejects.toBeInstanceOf(LoadStateError);
  });
});
