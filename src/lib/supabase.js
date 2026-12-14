import { createClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";

// Values come from .env.local (local dev) or Render environment variables.
// The anon key is safe in frontend code: it can only do what your Row Level
// Security policies allow.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseReady = Boolean(url && anonKey);

/**
 * Auth options for the Supabase client.
 *
 * Native (Android): PKCE. The magic link that comes back through
 * tideline://auth-callback carries only a one-time `?code=`, which is useless
 * without the code verifier that this app saved when it asked for the link.
 * Any other app that registers the same tideline:// scheme and catches the
 * link gets nothing it can sign in with. (The default "implicit" flow put the
 * access and refresh tokens themselves in that link.)
 *
 * Web: unchanged ("implicit"). The link returns to the site's own https
 * address, so no other app can claim it, and implicit keeps the link working
 * when it's opened in a different browser from the one that asked for it.
 */
export function supabaseAuthOptions(isNative) {
  return { flowType: isNative ? "pkce" : "implicit" };
}

export const supabase = supabaseReady
  ? createClient(url, anonKey, { auth: supabaseAuthOptions(Capacitor.isNativePlatform()) })
  : null;
