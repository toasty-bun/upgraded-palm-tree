// ---------- Storage adapter: journaling ----------
// Same dual-path shape as lib/storage.js and lib/colorStorage.js: Supabase
// when configured, a namespaced localStorage fallback otherwise.

import { supabase, supabaseReady } from "./supabase.js";

const LOCAL_KEY = "tideline-journal-v1";

function readLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocal(value) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(value));
}

function newId() {
  return crypto.randomUUID();
}

export async function loadEntries() {
  if (!supabaseReady) return readLocal();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("journal_entries")
    .select("id, local_date, body, color_checkin_group_id, created_at, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("loadEntries failed:", error.message);
    return [];
  }
  return data ?? [];
}

/** Creates one entry and returns the saved row (with its id/timestamps). */
export async function createEntry({ localDate, body, colorCheckinGroupId = null }) {
  if (!supabaseReady) {
    const now = new Date().toISOString();
    const row = {
      id: newId(), local_date: localDate, body,
      color_checkin_group_id: colorCheckinGroupId, created_at: now, updated_at: now,
    };
    writeLocal([...readLocal(), row]);
    return row;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: user.id, local_date: localDate, body,
      color_checkin_group_id: colorCheckinGroupId,
    })
    .select("id, local_date, body, color_checkin_group_id, created_at, updated_at")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

/** patch: any of { body, color_checkin_group_id }. */
export async function updateEntry(id, patch) {
  const updated_at = new Date().toISOString();

  if (!supabaseReady) {
    writeLocal(readLocal().map((e) => (e.id === id ? { ...e, ...patch, updated_at } : e)));
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { error } = await supabase
    .from("journal_entries")
    .update({ ...patch, updated_at })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
}

/** Deletes every journal entry for this user. */
export async function clearAllEntries() {
  if (!supabaseReady) {
    localStorage.removeItem(LOCAL_KEY);
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("journal_entries").delete().eq("user_id", user.id);
}

export async function deleteEntry(id) {
  if (!supabaseReady) {
    writeLocal(readLocal().filter((e) => e.id !== id));
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from("journal_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
}
