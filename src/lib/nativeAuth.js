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
// Native builds use Supabase's PKCE flow (see supabase.js), so the link that
// arrives here carries only a one-time ?code=. A custom scheme can be
// registered by any app on the phone; with PKCE, an app that catches the
// link can't use the code, because the code verifier never leaves this app.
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

function isAuthCallback(parsed) {
  const expected = new URL(NATIVE_AUTH_REDIRECT);
  return parsed.protocol === expected.protocol && parsed.host === expected.host;
}

/**
 * Completes sign-in from a deep link the OS handed the app.
 *
 * Only a PKCE `?code=` is accepted. Tokens placed directly in the link
 * (`#access_token=...`, the old implicit flow) are refused: this app never
 * asks for them any more, so a link carrying them came from somewhere else
 * and could sign the phone into another person's account.
 *
 * Returns { status } where status is one of:
 *   "signed-in" | "error" | "rejected" | "ignored"
 */
export async function completeNativeSignIn(url, auth) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { status: "ignored" };
  }
  if (!isAuthCallback(parsed)) return { status: "ignored" };

  const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ""));
  const query = parsed.searchParams;

  // Supabase reports an expired or already-used link with error params,
  // in the query for PKCE and in the fragment for older links.
  const errorText =
    query.get("error_description") || query.get("error") ||
    fragment.get("error_description") || fragment.get("error");
  if (errorText) return { status: "error", message: errorText };

  const code = query.get("code");
  if (code) {
    try {
      const { error } = await auth.exchangeCodeForSession(code);
      if (error) return { status: "error", message: error.message };
      return { status: "signed-in" };
    } catch (err) {
      return { status: "error", message: err?.message || String(err) };
    }
  }

  if (fragment.get("access_token") || fragment.get("refresh_token")) {
    return { status: "rejected", message: "Sign-in link carried tokens instead of a code" };
  }

  return { status: "ignored" };
}

/** Registers the deep-link listener that completes magic-link sign-in when
 * the OS hands the app a tideline://auth-callback URL. No-ops on web. */
export async function initNativeAuthListener() {
  if (!Capacitor.isNativePlatform() || !supabaseReady) return;

  const { App } = await import("@capacitor/app");
  App.addListener("appUrlOpen", async ({ url }) => {
    const result = await completeNativeSignIn(url, supabase.auth);
    if (result.status === "error" || result.status === "rejected") {
      console.error("Native auth deep link failed:", result.message);
    }
  });
}
