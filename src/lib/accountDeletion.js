import { supabase } from "./supabase.js";

/**
 * Permanently deletes the signed-in user's Supabase Auth account by invoking
 * the delete-account Edge Function. The function identifies the caller from
 * their own access token (never a client-supplied id), and deleting the
 * auth.users row cascades to remove every table's rows for that user — see
 * supabase/functions/delete-account/index.ts.
 *
 * Throws on failure so the caller can show an error instead of assuming the
 * account is gone.
 */
export async function deleteAccount() {
  const { data, error } = await supabase.functions.invoke("delete-account");
  if (error) throw error;
  return data;
}
