import { describe, it, expect, vi, afterEach } from "vitest";
import { createClient as realCreateClient } from "@supabase/supabase-js";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.doUnmock("@capacitor/core");
  vi.doUnmock("@supabase/supabase-js");
});

async function loadClientModule({ native }) {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  vi.doMock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native } }));
  const createClient = vi.fn(() => ({ auth: {} }));
  vi.doMock("@supabase/supabase-js", () => ({ createClient }));
  await import("./supabase.js");
  return createClient;
}

describe("Supabase client auth flow", () => {
  it("uses PKCE in the Android app", async () => {
    const createClient = await loadClientModule({ native: true });
    expect(createClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "anon-key",
      expect.objectContaining({ auth: expect.objectContaining({ flowType: "pkce" }) }),
    );
  });

  it("keeps the web on the implicit flow", async () => {
    const createClient = await loadClientModule({ native: false });
    expect(createClient.mock.calls[0][2].auth.flowType).toBe("implicit");
  });
});

describe("PKCE magic-link request", () => {
  it("sends a code challenge, so the link comes back with a code instead of tokens", async () => {
    const fetch = vi.fn(async () => new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
    const client = realCreateClient("https://example.supabase.co", "anon-key", {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "pkce-test" },
      global: { fetch },
    });

    const { error } = await client.auth.signInWithOtp({
      email: "someone@example.com",
      options: { emailRedirectTo: "tideline://auth-callback" },
    });
    expect(error).toBeNull();

    const otpCall = fetch.mock.calls.find(([url]) => String(url).includes("/auth/v1/otp"));
    expect(otpCall).toBeTruthy();
    const body = JSON.parse(otpCall[1].body);
    expect(body.code_challenge).toMatch(/\S{20,}/);
    expect(body.code_challenge_method).toBe("s256");
    expect(String(otpCall[0])).toContain("redirect_to=tideline");
    // The verifier stays on the device, in this app's own storage.
    expect(window.localStorage.getItem("pkce-test-code-verifier")).toBeTruthy();
  });
});
