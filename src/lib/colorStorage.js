// ---------- Storage adapter: emotional color tracking ----------
// Same dual-path shape as lib/storage.js: Supabase when configured, a
// namespaced localStorage fallback otherwise, so local dev keeps working
// without an account. Palette overrides and check-ins are their own tables
// (see supabase-emotion-setup.sql) — intentionally separate from the
// existing `states` blob so this feature can't corrupt or collide with
// existing task/energy data.

import { supabase, supabaseReady } from "./supabase.js";

const LOCAL_PALETTE_KEY = "tideline-palette-v1";
const LOCAL_CHECKINS_KEY = "tideline-checkins-v1";

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function newId() {
  return crypto.randomUUID();
}

// ---------- Palette overrides ----------

export async function loadPaletteOverrides() {
  if (!supabaseReady) return readLocal(LOCAL_PALETTE_KEY, []);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("emotion_palette")
    .select("color_key, label, hex, archived")
    .eq("user_id", user.id);

  if (error) {
    console.error("loadPaletteOverrides failed:", error.message);
    return [];
  }
  return data ?? [];
}

/** entry: { color_key, label, hex, archived } — upserts by color_key. */
export async function savePaletteEntry(entry) {
  if (!supabaseReady) {
    const all = readLocal(LOCAL_PALETTE_KEY, []);
    const next = all.filter((e) => e.color_key !== entry.color_key).concat([entry]);
    writeLocal(LOCAL_PALETTE_KEY, next);
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { error } = await supabase
    .from("emotion_palette")
    .upsert({ user_id: user.id, ...entry }, { onConflict: "user_id,color_key" });
  if (error) throw new Error(error.message);
}

// ---------- Color check-ins ----------

export async function loadCheckins() {
  if (!supabaseReady) return readLocal(LOCAL_CHECKINS_KEY, []);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("color_checkins")
    .select("id, checkin_group_id, local_date, color_key, hex_snapshot, label_snapshot")
    .eq("user_id", user.id)
    .order("local_date", { ascending: true });

  if (error) {
    console.error("loadCheckins failed:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * Record one check-in event: one or more colors picked together.
 * colors: [{ key, label, hex }]. Returns the rows that were saved
 * (snapshotted, with ids), sharing a single checkin_group_id.
 */
export async function addCheckin({ localDate, colors }) {
  const checkinGroupId = newId();
  const rows = colors.map((c) => ({
    checkin_group_id: checkinGroupId,
    local_date: localDate,
    color_key: c.key,
    hex_snapshot: c.hex,
    label_snapshot: c.label,
  }));

  if (!supabaseReady) {
    const withIds = rows.map((r) => ({ id: newId(), ...r }));
    const all = readLocal(LOCAL_CHECKINS_KEY, []);
    writeLocal(LOCAL_CHECKINS_KEY, [...all, ...withIds]);
    return withIds;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { data, error } = await supabase
    .from("color_checkins")
    .insert(rows.map((r) => ({ user_id: user.id, ...r })))
    .select("id, checkin_group_id, local_date, color_key, hex_snapshot, label_snapshot");
  if (error) throw new Error(error.message);
  return data;
}

/** Deletes every palette override and every check-in for this user. */
export async function clearAllColorData() {
  if (!supabaseReady) {
    localStorage.removeItem(LOCAL_PALETTE_KEY);
    localStorage.removeItem(LOCAL_CHECKINS_KEY);
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("emotion_palette").delete().eq("user_id", user.id);
  await supabase.from("color_checkins").delete().eq("user_id", user.id);
}

export async function deleteCheckinGroup(checkinGroupId) {
  if (!supabaseReady) {
    const all = readLocal(LOCAL_CHECKINS_KEY, []);
    writeLocal(LOCAL_CHECKINS_KEY, all.filter((c) => c.checkin_group_id !== checkinGroupId));
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from("color_checkins")
    .delete()
    .eq("user_id", user.id)
    .eq("checkin_group_id", checkinGroupId);
  if (error) throw new Error(error.message);
}
