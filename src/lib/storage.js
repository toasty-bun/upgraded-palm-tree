// ---------- Storage adapter: Supabase edition ----------
// Same three-function interface as the localStorage version, so the rest of
// the app doesn't care where data lives. One row per user in the `states`
// table (user_id, data jsonb). Row Level Security keeps each user to their own
// row. If Supabase isn't configured (no env vars), falls back to localStorage
// so local development still works.

import { supabase, supabaseReady } from "./supabase.js";

const LOCAL_KEY = "tideline-state-v1";

export async function loadState() {
  if (!supabaseReady) {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("states")
    .select("data")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("loadState failed:", error.message);
    return null;
  }
  return data?.data ?? null;
}

export async function saveState(state) {
  if (!supabaseReady) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { error } = await supabase
    .from("states")
    .upsert({ user_id: user.id, data: state }, { onConflict: "user_id" });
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
