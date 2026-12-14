// ---------- Storage adapter: Supabase edition ----------
// Same three-function interface as the localStorage version, so the rest of
// the app doesn't care where data lives. One row per user in the `states`
// table (user_id, data jsonb). Row Level Security keeps each user to their own
// row. If Supabase isn't configured (no env vars), falls back to localStorage
// so local development still works.

import { supabase, supabaseReady } from "./supabase.js";

const LOCAL_KEY = "tideline-state-v1";

// How long a load may take before we give up and show the retry screen,
// instead of leaving the app on a blank screen on a stalled connection.
export const LOAD_TIMEOUT_MS = 15000;

// Thrown when the saved state could not be read (network error, timeout,
// signed-out session, unreadable local data). It must never be treated as
// "this user has no data yet": doing that used to reset the app to an empty
// state and then save it over the user's real row.
export class LoadStateError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "LoadStateError";
  }
}

// The signed-in user's id from the locally stored session. Unlike
// auth.getUser(), getSession() doesn't need the network unless the token has
// to be refreshed, so a weak connection is less likely to make it fail.
async function currentUserId() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data?.session?.user?.id ?? null;
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new LoadStateError("Loading timed out")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function readRemoteState() {
  let userId;
  try {
    userId = await currentUserId();
  } catch (err) {
    throw new LoadStateError(`Couldn't read the session: ${err.message}`, { cause: err });
  }
  if (!userId) throw new LoadStateError("Not signed in");

  const { data, error } = await supabase
    .from("states")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new LoadStateError(error.message, { cause: error });
  return data?.data ?? null;
}

/**
 * Resolves to the saved state, or to null only when the load succeeded and
 * this user has no saved state yet (a brand-new account). Any failure rejects
 * with a LoadStateError, so callers can't mistake it for a new account.
 */
export async function loadState() {
  if (!supabaseReady) {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (err) {
      throw new LoadStateError("Saved local data couldn't be read", { cause: err });
    }
  }

  try {
    return await withTimeout(readRemoteState(), LOAD_TIMEOUT_MS);
  } catch (err) {
    console.error("loadState failed:", err.message);
    throw err instanceof LoadStateError ? err : new LoadStateError(err.message, { cause: err });
  }
}

export async function saveState(state) {
  if (!supabaseReady) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    return;
  }

  const userId = await currentUserId();
  if (!userId) throw new Error("Not signed in");

  const { error } = await supabase
    .from("states")
    .upsert({ user_id: userId, data: state }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}

export async function clearState() {
  if (!supabaseReady) {
    localStorage.removeItem(LOCAL_KEY);
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("states").delete().eq("user_id", user.id);
}
