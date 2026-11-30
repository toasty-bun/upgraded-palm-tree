// ---------- Native magic-link auth completion (Capacitor) ----------
// Web keeps using window.location.origin (already works, unchanged). Inside
// a Capacitor WebView that origin resolves to https://localhost, which no
// email client can route back to — so native builds redirect to a custom
// URL scheme instead, registered in android/app/src/main/AndroidManifest.xml
// (and the iOS equivalent, once that platform is added). This is the
// custom-scheme approach from the Phase 4 plan (Option A): works with no
// developer account. Universal Links/App Links (Option B) can replace it
// later without touching this file's call sites, once tidelineapp.com hosts
// the required .well-known association files.
//
// IMPORTANT: this scheme must also be added to the Supabase project's
// Auth -> URL Configuration -> Redirect URLs allowlist (tideline://auth-callback)
// before a real device can complete sign-in — that's a dashboard setting on
// the live Supabase project, not something this repo can configure.

import { Capacitor } from "@capacitor/core";
import { supabase, supabaseReady } from "./supabase.js";

export const NATIVE_AUTH_REDIRECT = "tideline://auth-callback";

export function nativeAuthRedirectUrl() {
  return Capacitor.isNativePlatform() ? NATIVE_AUTH_REDIRECT : window.location.origin;
}

/** Registers the deep-link listener that completes magic-link sign-in when
 * the OS hands the app a tideline://auth-callback URL. No-ops on web. */
export async function initNativeAuthListener() {
  if (!Capacitor.isNativePlatform() || !supabaseReady) return;

  const { App } = await import("@capacitor/app");
  App.addListener("appUrlOpen", async ({ url }) => {
    try {
      const parsed = new URL(url);

      // PKCE flow: ?code=...
      const code = parsed.searchParams.get("code");
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
        return;
      }

      // Implicit flow: #access_token=...&refresh_token=...
      const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ""));
      const access_token = fragment.get("access_token");
      const refresh_token = fragment.get("refresh_token");
      if (access_token && refresh_token) {
        await supabase.auth.setSession({ access_token, refresh_token });
      }
    } catch (err) {
      console.error("Native auth deep link failed:", err.message);
    }
  });
}
