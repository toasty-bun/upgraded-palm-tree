import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// A small stand-in for the Supabase client: each test sets what the session
// lookup and the `states` query return.
const mock = vi.hoisted(() => ({
  session: { data: { session: { user: { id: "user-1" } } }, error: null },
  query: { data: { data: { tasks: [{ id: 1 }] } }, error: null },
  queryPromise: null,
  upsert: { error: null },
  calls: [],
}));

vi.mock("./supabase.js", () => {
  const from = (table) => {
    const builder = {
      select: () => builder,
      eq: (col, val) => { mock.calls.push(["eq", table, col, val]); return builder; },
      maybeSingle: () => mock.queryPromise ?? Promise.resolve(mock.query),
      upsert: (row, opts) => { mock.calls.push(["upsert", table, row, opts]); return Promise.resolve(mock.upsert); },
    };
    return builder;
  };
  return {
    supabaseReady: true,
    supabase: {
      auth: {
        getSession: () => (mock.session instanceof Error ? Promise.reject(mock.session) : Promise.resolve(mock.session)),
        getUser: vi.fn(() => { throw new Error("getUser should not be called"); }),
      },
      from,
    },
  };
});

import { loadState, saveState, LoadStateError, LOAD_TIMEOUT_MS } from "./storage.js";

beforeEach(() => {
  mock.session = { data: { session: { user: { id: "user-1" } } }, error: null };
  mock.query = { data: { data: { tasks: [{ id: 1 }] } }, error: null };
  mock.queryPromise = null;
  mock.upsert = { error: null };
  mock.calls = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("loadState (Supabase)", () => {
  it("returns the saved state for the signed-in user", async () => {
    await expect(loadState()).resolves.toEqual({ tasks: [{ id: 1 }] });
    expect(mock.calls).toContainEqual(["eq", "states", "user_id", "user-1"]);
  });

  it("returns null only when the load worked and there is no saved row", async () => {
    mock.query = { data: null, error: null };
    await expect(loadState()).resolves.toBeNull();
  });

  it("rejects, instead of returning null, when the query fails", async () => {
    mock.query = { data: null, error: { message: "Failed to fetch" } };
    await expect(loadState()).rejects.toBeInstanceOf(LoadStateError);
  });

  it("rejects when the query itself throws (network down)", async () => {
    mock.queryPromise = Promise.reject(new TypeError("NetworkError"));
    await expect(loadState()).rejects.toBeInstanceOf(LoadStateError);
  });

  it("rejects when the session can't be read", async () => {
    mock.session = { data: { session: null }, error: { message: "refresh failed" } };
    await expect(loadState()).rejects.toBeInstanceOf(LoadStateError);
  });

  it("rejects when the session lookup throws", async () => {
    mock.session = new Error("offline");
    await expect(loadState()).rejects.toBeInstanceOf(LoadStateError);
  });

  it("rejects when there is no signed-in session", async () => {
    mock.session = { data: { session: null }, error: null };
    await expect(loadState()).rejects.toBeInstanceOf(LoadStateError);
  });

  it("rejects when the load never answers", async () => {
    vi.useFakeTimers();
    mock.queryPromise = new Promise(() => {});
    const result = loadState();
    const assertion = expect(result).rejects.toBeInstanceOf(LoadStateError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS + 1);
    await assertion;
  });
});

describe("saveState (Supabase)", () => {
  it("upserts the state under the session's user id", async () => {
    await saveState({ tasks: [] });
    expect(mock.calls).toContainEqual([
      "upsert", "states", { user_id: "user-1", data: { tasks: [] } }, { onConflict: "user_id" },
    ]);
  });

  it("throws when there is no signed-in session", async () => {
    mock.session = { data: { session: null }, error: null };
    await expect(saveState({ tasks: [] })).rejects.toThrow("Not signed in");
    expect(mock.calls.some(([op]) => op === "upsert")).toBe(false);
  });

  it("throws when the upsert fails", async () => {
    mock.upsert = { error: { message: "boom" } };
    await expect(saveState({ tasks: [] })).rejects.toThrow("boom");
  });
});
